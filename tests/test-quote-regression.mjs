import { findQuoteAtOffset } from "../src/codeblock.ts";

let passed = 0, failed = 0;
function check(name, actual, expected) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) { passed++; console.log(`  ok   ${name}`); }
  else { failed++; console.log(`  FAIL ${name}\n        expected ${e}\n        actual   ${a}`); }
}

function off(text, line, ch) {
  let offset = 0;
  for (let i = 0; i < line; i++) {
    const nl = text.indexOf("\n", offset);
    if (nl === -1) return text.length;
    offset = nl + 1;
  }
  return offset + ch;
}

// The EXACT document from the user's report.
const t = "> test\n> Text\n> 123\n> last line note\n\nabc\n\n> test\n>> nested 1\n>>> nested 2\n> > > nested 3\n> > >> nested 4";

// Key behavior of findQuoteAtOffset against raw Markdown source: cursor
// anywhere in a block returns the FULL enclosing block; blank lines and
// normal text return null. NOTE: these tests cover only the pure extraction
// logic, not how Obsidian's getValue()/getCursor() hand positions to it —
// that integration path is verified separately against live Obsidian.

// --- Cursor in FIRST blockquote -> only first block (whole, no tabs) ---
check("cursor L0 in first block", findQuoteAtOffset(t, off(t, 0, 3)), "test\nText\n123\nlast line note");
check("cursor L1 in first block", findQuoteAtOffset(t, off(t, 1, 5)), "test\nText\n123\nlast line note");
check("cursor L2 in first block", findQuoteAtOffset(t, off(t, 2, 4)), "test\nText\n123\nlast line note");
check("cursor L3 (last) in first block", findQuoteAtOffset(t, off(t, 3, 5)), "test\nText\n123\nlast line note");

// --- Blank lines and normal text -> nothing copied ---
check("cursor on blank L4 -> null", findQuoteAtOffset(t, off(t, 4, 0)), null);
check("cursor on 'abc' L5 -> null", findQuoteAtOffset(t, off(t, 5, 1)), null);
check("cursor on blank L6 -> null", findQuoteAtOffset(t, off(t, 6, 0)), null);

// --- Cursor in SECOND blockquote -> only second block (whole, with tabs) ---
const sec = "test\n\tnested 1\n\t\tnested 2\n\t\tnested 3\n\t\t\tnested 4";
check("cursor L7 in second block", findQuoteAtOffset(t, off(t, 7, 2)), "test\n\tnested 1\n\t\tnested 2\n\t\tnested 3\n\t\t\tnested 4");
check("cursor L8 nested1 in second block", findQuoteAtOffset(t, off(t, 8, 5)), sec);
check("cursor L9 nested2 in second block", findQuoteAtOffset(t, off(t, 9, 6)), sec);
check("cursor L10 > > > in second block", findQuoteAtOffset(t, off(t, 10, 6)), sec);
check("cursor L11 (last) in second block", findQuoteAtOffset(t, off(t, 11, 5)), sec);

// --- Sanity: a single block still works end-to-end ---
const solo = "> only\n> here";
check("single block cursor mid", findQuoteAtOffset(solo, off(solo, 1, 2)), "only\nhere");

// --- User report: TWO blank lines between blocks; blocks must stay apart ---
const t2 = "> test\n> Text\n> 123\n> last line note\n\n\nnormal text\n\n\n> test\n>> nested 1\n>>> nested 2\n> > > nested 3\n> > >> nested 4 ";
const first2 = "test\nText\n123\nlast line note";
const second2 = "test\n\tnested 1\n\t\tnested 2\n\t\tnested 3\n\t\t\tnested 4 ";
check("2-blank doc: cursor L0", findQuoteAtOffset(t2, off(t2, 0, 2)), first2);
check("2-blank doc: cursor L3", findQuoteAtOffset(t2, off(t2, 3, 5)), first2);
check("2-blank doc: cursor on 'normal text'", findQuoteAtOffset(t2, off(t2, 6, 3)), null);
check("2-blank doc: cursor on blank L5", findQuoteAtOffset(t2, off(t2, 5, 0)), null);
check("2-blank doc: cursor in second block", findQuoteAtOffset(t2, off(t2, 9, 2)), second2);
check("2-blank doc: cursor last line", findQuoteAtOffset(t2, off(t2, 13, 5)), second2);

// --- Regression: quote runs separated ONLY by blank lines must not merge ---
const t3 = "> test\n> Text\n\n\n> test\n>> nested 1";
check("blank-only sep: first block", findQuoteAtOffset(t3, off(t3, 1, 2)), "test\nText");
check("blank-only sep: second block", findQuoteAtOffset(t3, off(t3, 4, 2)), "test\n\tnested 1");

// --- Regression: a '>' separator line must not merge the runs around it ---
const t4 = "> a\n> b\n\n> normal text\n\n> c\n>> d";
check("'>' sep: first block", findQuoteAtOffset(t4, off(t4, 1, 2)), "a\nb");
check("'>' sep: middle block", findQuoteAtOffset(t4, off(t4, 3, 3)), "normal text");
check("'>' sep: last block", findQuoteAtOffset(t4, off(t4, 5, 2)), "c\n\td");

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
