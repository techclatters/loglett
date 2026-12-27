/**
 * Line-based three-way merge for the journal. Given the common `base` and two
 * divergent edits (`mine`, `theirs`), it combines non-overlapping changes and
 * marks true overlaps with conflict markers (so no text is ever lost).
 */

export interface MergeResult {
  text: string
  conflicted: boolean
}

export const CONFLICT_START = "<<<<<<< Yours"
export const CONFLICT_MID = "======="
export const CONFLICT_END = ">>>>>>> Theirs"

function split(text: string): string[] {
  return text.split("\n")
}

function equal(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

/** Find a line common to mine & theirs (at/after mi/ti) that also exists in base. */
function nextAnchor(
  mine: string[],
  mi: number,
  theirs: string[],
  ti: number,
  base: string[],
  bi: number
): { dm: number; dt: number; bp: number } | null {
  for (let dm = 0; mi + dm < mine.length; dm++) {
    const line = mine[mi + dm]
    for (let dt = 0; ti + dt < theirs.length; dt++) {
      if (theirs[ti + dt] !== line) continue
      const bp = base.indexOf(line, bi)
      if (bp !== -1) return { dm, dt, bp }
    }
  }
  return null
}

export function threeWayMerge(
  base: string,
  mine: string,
  theirs: string
): MergeResult {
  const b = split(base)
  const m = split(mine)
  const t = split(theirs)
  const out: string[] = []
  let conflicted = false

  const emitRegion = (
    baseRegion: string[],
    mineRegion: string[],
    theirsRegion: string[]
  ) => {
    if (equal(mineRegion, theirsRegion)) out.push(...mineRegion)
    else if (equal(mineRegion, baseRegion)) out.push(...theirsRegion)
    else if (equal(theirsRegion, baseRegion)) out.push(...mineRegion)
    else {
      conflicted = true
      out.push(CONFLICT_START, ...mineRegion, CONFLICT_MID, ...theirsRegion, CONFLICT_END)
    }
  }

  let bi = 0
  let mi = 0
  let ti = 0

  for (;;) {
    // Emit the common prefix (all three agree).
    while (
      bi < b.length &&
      mi < m.length &&
      ti < t.length &&
      b[bi] === m[mi] &&
      m[mi] === t[ti]
    ) {
      out.push(b[bi])
      bi++
      mi++
      ti++
    }

    if (mi >= m.length && ti >= t.length) break

    // Both sides made the same change from here on.
    if (equal(m.slice(mi), t.slice(ti))) {
      out.push(...m.slice(mi))
      break
    }

    const anchor = nextAnchor(m, mi, t, ti, b, bi)
    if (!anchor) {
      emitRegion(b.slice(bi), m.slice(mi), t.slice(ti))
      break
    }

    emitRegion(
      b.slice(bi, anchor.bp),
      m.slice(mi, mi + anchor.dm),
      t.slice(ti, ti + anchor.dt)
    )
    out.push(m[mi + anchor.dm])

    bi = anchor.bp + 1
    mi = mi + anchor.dm + 1
    ti = ti + anchor.dt + 1
  }

  return { text: out.join("\n"), conflicted }
}
