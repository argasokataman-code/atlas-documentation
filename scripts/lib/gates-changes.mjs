// gates-changes.mjs — a new document version must point at a registered change request, and
// every registered change request must carry a complete lifecycle.
//
// The release gates prove that a version has a date and a frozen file. They do not prove that
// anyone asked for the change, who approved it, or where its lifecycle is recorded. Two gates
// close that gap:
//   change-request   every governed document whose latest CHANGELOG entry is dated on or after
//                    the cutoff cites a CR-NNN id listed in the register.
//   change-lifecycle every registered CR has a detail section with a row for each configured
//                    lifecycle stage, the register draws the lifecycle, and the status column
//                    stays inside the configured values.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { matchesAny } from "./config.mjs";

const ENTRY_RE = /^##\s*\[?v?(\d+(?:\.\d+)*)\]?\s*[-–]\s*(\d{4}-\d{2}-\d{2})\s*$/;
const CR_RE = /\bCR-\d{3,}\b/g;
const FENCE_RE = /^\s*```/;

function stripFences(text) {
  return text.replace(/^\s*```[\s\S]*?^\s*```/gm, "");
}

function tableCells(line) {
  const t = line.trim();
  if (!t.startsWith("|") || !t.endsWith("|")) return null;
  return t.slice(1, -1).split("|").map((c) => c.trim());
}

function isSeparator(line) {
  return /^\s*\|[\s:|-]+\|\s*$/.test(line);
}

/** Register tables: header + rows. Only tables whose first column holds CR ids are returned. */
function readRegister(text) {
  const lines = stripFences(text).split("\n");
  const tables = [];
  const rows = new Map();
  for (let i = 0; i < lines.length; i++) {
    const head = tableCells(lines[i]);
    if (!head || !isSeparator(lines[i + 1] || "")) continue;
    const table = { header: head, rows: [] };
    let j = i + 2;
    while (j < lines.length) {
      const cells = tableCells(lines[j]);
      if (!cells || isSeparator(lines[j])) break;
      table.rows.push({ cells, line: j + 1 });
      const id = cells[0];
      if (/^CR-\d{3,}$/.test(id)) rows.set(id, { cells, header: head, line: j + 1 });
      j++;
    }
    tables.push(table);
    i = j - 1;
  }
  return { tables, rows };
}

function normalizeCell(cell) {
  return cell.replace(/[`*_]/g, "").trim();
}

export function lintChangeRequests(root, files, opts = {}) {
  const fails = [];
  const registerRel = opts.register || "docs/changes/CHANGES.md";
  const cutoff = opts.cutoff || null;
  const grandfathered = opts.grandfathered || {};
  const ruleDocs = opts.ruleDocs || [];
  const lifecycle = Array.isArray(opts.lifecycle) ? opts.lifecycle : [];
  const statusLabel = (opts.statusLabel || "Status").toLowerCase();
  const statusValues = Array.isArray(opts.statusValues) ? opts.statusValues.map((v) => v.toLowerCase()) : null;
  const registerAbs = join(root, registerRel);
  const registerExists = existsSync(registerAbs);

  // --- change-request -------------------------------------------------------------------------
  if (cutoff) {
    if (!registerExists) {
      fails.push({
        file: registerRel,
        rule: "change-request",
        line: 0,
        msg: `change-request gate is enabled but the register does not exist: ${registerRel}`,
      });
    }
    const registered = new Set();
    if (registerExists) {
      const { rows } = readRegister(readFileSync(registerAbs, "utf8"));
      for (const id of rows.keys()) registered.add(id);
    }

    for (const rel of files) {
      if (rel === registerRel) continue;
      if (ruleDocs.length && matchesAny(rel, ruleDocs)) continue;
      const abs = join(root, rel);
      if (!existsSync(abs)) continue;
      const logPath = join(dirname(abs), "CHANGELOG.md");
      if (!existsSync(logPath)) continue;

      const logRel = join(dirname(rel), "CHANGELOG.md").replaceAll("\\", "/");
      const lines = readFileSync(logPath, "utf8").split("\n");
      const start = lines.findIndex((l) => ENTRY_RE.test(l.trim()));
      if (start < 0) continue;
      const head = ENTRY_RE.exec(lines[start].trim());
      if (head[2] < cutoff) continue;
      if (grandfathered[logRel] === head[1]) continue;

      let end = lines.length;
      for (let i = start + 1; i < lines.length; i++) {
        if (/^##\s/.test(lines[i])) {
          end = i;
          break;
        }
      }
      const entry = lines.slice(start, end).join("\n");
      const refs = [...new Set(entry.match(CR_RE) || [])];
      if (refs.length === 0) {
        fails.push({
          file: rel,
          rule: "change-request",
          line: 0,
          msg: `latest changelog entry ${head[1]} (${head[2]}) cites no CR id; add CR-NNN and record it in ${registerRel}`,
        });
        continue;
      }
      const unknown = refs.filter((id) => !registered.has(id));
      if (unknown.length) {
        fails.push({
          file: rel,
          rule: "change-request",
          line: 0,
          msg: `latest changelog cites unregistered CR (${unknown.join(", ")}); add the row to ${registerRel}`,
        });
      }
    }
  }

  // --- change-lifecycle -----------------------------------------------------------------------
  if (registerExists && (lifecycle.length || statusValues)) {
    const text = readFileSync(registerAbs, "utf8");
    const { rows } = readRegister(text);
    const registerLine = (id) => rows.get(id)?.line || 0;

    const hasDiagram = /```mermaid[\s\S]*?(?:stateDiagram|flowchart)[\s\S]*?```/.test(text);
    if (lifecycle.length && !hasDiagram) {
      fails.push({
        file: registerRel,
        rule: "change-lifecycle",
        line: 0,
        msg: "register has no lifecycle Mermaid diagram; add a stateDiagram or flowchart block",
      });
    }

    // Status column in the register table must stay inside the configured values.
    if (statusValues) {
      for (const [id, row] of rows) {
        const col = row.header.findIndex((h) => normalizeCell(h).toLowerCase() === statusLabel);
        if (col < 0) {
          fails.push({
            file: registerRel,
            rule: "change-lifecycle",
            line: 0,
            msg: `register table has no "${opts.statusLabel || "Status"}" column; every CR needs a status`,
          });
          break;
        }
        const value = normalizeCell(row.cells[col] || "");
        if (!value || !statusValues.includes(value.toLowerCase())) {
          fails.push({
            file: registerRel,
            rule: "change-lifecycle",
            line: row.line,
            msg: `${id} status "${value || "(empty)"}" is not one of ${opts.statusValues.join(", ")}`,
          });
        }
      }
    }

    // Every CR has a detail heading and a lifecycle table holding every configured stage.
    const lines = text.split("\n");
    for (const id of rows.keys()) {
      const headIndex = lines.findIndex((l) => {
        const m = /^(#{2,4})\s+/.exec(l);
        return m && new RegExp(`\\b${id}\\b`).test(l);
      });
      if (headIndex < 0) {
        fails.push({
          file: registerRel,
          rule: "change-lifecycle",
          line: registerLine(id),
          msg: `${id} has no detail section heading; add "## N. ${id} <title>" with the lifecycle table`,
        });
        continue;
      }
      const level = /^(#{2,4})\s+/.exec(lines[headIndex])[1].length;
      let end = lines.length;
      for (let i = headIndex + 1; i < lines.length; i++) {
        const m = /^(#{1,6})\s+/.exec(lines[i]);
        if (m && m[1].length <= level) {
          end = i;
          break;
        }
      }
      const section = lines.slice(headIndex, end);
      const stageStatus = new Map();
      for (const line of section) {
        if (FENCE_RE.test(line)) continue;
        const cells = tableCells(line);
        if (!cells || cells.length < 2 || isSeparator(line)) continue;
        const stage = normalizeCell(cells[0]);
        if (lifecycle.some((s) => s.toLowerCase() === stage.toLowerCase())) {
          stageStatus.set(stage.toLowerCase(), normalizeCell(cells[1]));
        }
      }
      const missing = [];
      for (const stage of lifecycle) {
        const value = stageStatus.get(stage.toLowerCase());
        if (value === undefined) missing.push(`${stage} (missing row)`);
        else if (!value) missing.push(`${stage} (empty status)`);
      }
      if (missing.length) {
        fails.push({
          file: registerRel,
          rule: "change-lifecycle",
          line: headIndex + 1,
          msg: `${id} lifecycle table is incomplete: ${missing.join(", ")}`,
        });
      }
    }
  }

  return { fails };
}
