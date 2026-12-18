// Bulk IBAN checksum validator (ISO 13616 mod-97), one pass over the bytes.
//
// For each input line: spaces are stripped and letters upper-cased. The
// answer is "<CC> VALID" / "<CC> INVALID", where CC is the first two
// characters when both are ASCII letters, else "XX" (always INVALID then).
// A line is valid iff, after stripping, it is 15..34 characters, matches
// /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and the rearranged number (first four
// characters moved to the end, letters read as 10..35) is 1 mod 97.
//
// Speed, since the fastest correct entry wins:
// - The rearrangement is folded into the pass. The first four characters
//   LLDD expand to six decimal digits, so the rearranged value is
//   tail * 10^6 + head, and 10^6 mod 97 = 27. Head and tail are accumulated
//   as bytes arrive, tail reduced mod 97 only once it grows past 10^7
//   (small enough that the modulo stays on the fast integer path), so there is no string
//   building, no regular expression and no BigInt anywhere.
// - A line whose answer is already decided -- a non-letter among the first
//   two characters, a non-digit in the check digits, punctuation or a
//   non-ASCII byte later, or a 35th character -- is answered at once and
//   the rest of the line is skipped with Buffer's native indexOf instead
//   of being walked byte by byte.
// - Answers are written straight into a preallocated Buffer, grown by
//   doubling only if a test of mostly empty lines outruns the estimate.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

function solve(buf) {
  const n = buf.length;
  let cap = (n >> 1) + 64;
  let out = Buffer.allocUnsafe(cap);
  let o = 0;

  let pos = 0;   // characters seen on this line, spaces removed
  let c0 = 0;    // first letter of the line
  let c1 = 0;    // second letter of the line
  let head = 0;  // expanded value of the first four characters
  let tail = 0;  // running expanded value of the rest, reduced late

  // Write one answer line. `cc` packs the two country letters, or is 0 for
  // the XX answer; `valid` picks the word.
  const emit = (cc, valid) => {
    if (o + 11 > cap) {
      const bigger = Buffer.allocUnsafe(cap * 2);
      out.copy(bigger, 0, 0, o);
      out = bigger;
      cap *= 2;
    }
    if (cc === 0) {
      out[o] = 88; out[o + 1] = 88;               // XX
    } else {
      out[o] = cc >> 8; out[o + 1] = cc & 255;
    }
    out[o + 2] = 32;                              // space
    if (valid) {                                  // VALID\n
      out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76;
      out[o + 6] = 73; out[o + 7] = 68; out[o + 8] = 10;
      o += 9;
    } else {                                      // INVALID\n
      out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86;
      out[o + 6] = 65; out[o + 7] = 76; out[o + 8] = 73;
      out[o + 9] = 68; out[o + 10] = 10;
      o += 11;
    }
  };

  for (let i = 0; i < n; i++) {
    let b = buf[i];
    if (b === 10) {                               // LF ends the line
      if (pos < 2) emit(0, false);
      else emit((c0 << 8) | c1,
        pos >= 15 && ((tail % 97) * 27 + head) % 97 === 1);
      pos = 0; head = 0; tail = 0;
      continue;
    }
    if (b === 32) continue;                       // spaces are stripped
    if (b >= 97 && b <= 122) b -= 32;             // upper-case a-z

    if (pos >= 4) {
      if (pos > 33) {                             // a 35th character
        emit((c0 << 8) | c1, false);
      } else if (b >= 48 && b <= 57) {            // digit
        tail = tail * 10 + (b - 48);
        if (tail > 1e7) tail %= 97;
        pos++;
        continue;
      } else if (b >= 65 && b <= 90) {            // letter, read as 10..35
        tail = tail * 100 + (b - 55);
        if (tail > 1e7) tail %= 97;
        pos++;
        continue;
      } else {                                    // punctuation / non-ASCII
        emit((c0 << 8) | c1, false);
      }
    } else if (pos >= 2) {                        // the two check digits
      if (b >= 48 && b <= 57) {
        head = head * 10 + (b - 48);
        pos++;
        continue;
      }
      emit((c0 << 8) | c1, false);
    } else if (b >= 65 && b <= 90) {              // the two leading letters
      if (pos === 0) c0 = b; else c1 = b;
      head = head * 100 + (b - 55);
      pos++;
      continue;
    } else {                                      // fewer than 2 leading letters
      emit(0, false);
    }

    // The answer for this line is written; skip to its LF natively. The
    // loop's i++ then steps over that LF, and the state starts clean.
    const lf = buf.indexOf(10, i);
    if (lf < 0) return out.subarray(0, o);
    i = lf;
    pos = 0; head = 0; tail = 0;
  }

  // Graded input ends every line with LF, so a trailing partial line only
  // occurs for local stdin use; answer it too rather than dropping it.
  if (pos > 0) {
    if (pos < 2) emit(0, false);
    else emit((c0 << 8) | c1,
      pos >= 15 && ((tail % 97) * 27 + head) % 97 === 1);
  }
  return out.subarray(0, o);
}

let inputName = null;
try {
  for (const name of readdirSync('/input')) {
    if (name.endsWith('.in')) { inputName = name; break; }
  }
} catch {
  inputName = null;
}

if (inputName !== null) {
  writeFileSync('/output/' + inputName.slice(0, -3) + '.out',
    solve(readFileSync('/input/' + inputName)));
} else {
  // Local use only (the brief's sample check): stdin in, stdout out.
  process.stdout.write(solve(readFileSync(0)));
}
