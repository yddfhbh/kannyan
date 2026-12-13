// Presentation only: call after citation and claim verification.
// Preserve body URLs and turn source links into clickable preview-suppressed URLs.
export function formatChatDisplayAnswer(answer) {
  const lines = String(answer ?? '').replace(/\r\n/g, '\n').split('\n');
  const displayed = [];
  let fence = null;
  let inSourceSection = false;
  let separated = false;

  for (const line of lines) {
    const marker = line.match(/^\s*(\x60{3,}|~{3,})(.*)$/);
    if (fence) {
      displayed.push(line);
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
      continue;
    }
    if (marker) {
      fence = marker[1];
      displayed.push(line);
      inSourceSection = false;
      continue;
    }
    if (isSourceHeading(line)) {
      inSourceSection = true;
      separated = false;
      displayed.push(suppressSourceUrlPreviews(line));
      continue;
    }
    if (inSourceSection) {
      if (!line.replace(/\u2800/g, '').trim()) {
        displayed.push(line);
        separated = true;
        continue;
      }
      if (/^\s*(?:#{1,6}\s+|\*\*[^*]+\*\*\s*$)/.test(line) && !hasHttpUrl(line)) {
        inSourceSection = false;
      } else if (isSourceEntry(line) && (!separated || isExplicitSourceEntry(line))) {
        displayed.push(suppressSourceUrlPreviews(line));
        separated = false;
        continue;
      } else {
        inSourceSection = false;
      }
    }
    displayed.push(isStandaloneSourceUrlLine(line) ? suppressSourceUrlPreviews(line) : line);
  }
  return displayed.join('\n').trim() || '확인한 자료를 찾지 못했다냥.';
}

function normalizeSourceHeading(line) {
  return String(line ?? '').trim().replace(/^#{1,6}\s*/, '')
    .replace(/^(?:[-*•]\s+)?\*\*(.*?)\*\*/, '$1').trim();
}

function isSourceHeading(line) {
  return /^(?:출처(?:\s*(?:목록|자료|링크|URL))?|참고(?:\s*(?:자료|링크))?|공식\s*(?:출처|원문)|원문\s*(?:자료|링크)|sources?|references?)(?:\s*[:：].*)?$/i.test(normalizeSourceHeading(line));
}

function hasHttpUrl(line) {
  return /(?:https?:\/\/|www\.)/i.test(line);
}

function isSourceEntry(line) {
  return hasHttpUrl(line) || /^\s*(?:[-*•]\s+|\d+[.)]\s+|\[\d+\]\s+)/.test(line);
}

function isExplicitSourceEntry(line) {
  return isStandaloneSourceUrlLine(line) || /^\s*(?:[-*•]\s+|\d+[.)]\s+|\[\d+\]\s+|!?\[[^\]\n]*\]\()/.test(line);
}

function isStandaloneSourceUrlLine(line) {
  const value = normalizeSourceHeading(line);
  return /^<?(?:https?:\/\/|www\.)\S+>?$/i.test(value)
    || /^(?:URL|출처\s*URL|공식\s*원문\s*URL|원문\s*URL|링크)\s*[:：]\s*<?(?:https?:\/\/|www\.)/i.test(value)
    || /^\[\d+\]\s+/.test(value) && hasHttpUrl(value)
    || /^\[[^\]\n]+\]:\s*<?(?:https?:\/\/|www\.)/i.test(value);
}

function inlineCodeRanges(line) {
  const ticks = [...line.matchAll(/\x60+/g)];
  const ranges = [];
  for (let i = 0; i < ticks.length; i++) {
    const start = ticks[i];
    const end = ticks.findIndex((tick, j) => j > i && tick[0].length === start[0].length);
    if (end < 0) continue;
    ranges.push([start.index, ticks[end].index + ticks[end][0].length]);
    i = end;
  }
  return ranges;
}

function mapOutsideInlineCode(line, transform) {
  let cursor = 0, output = '';
  for (const [start, end] of inlineCodeRanges(line)) {
    output += transform(line.slice(cursor, start)) + line.slice(start, end);
    cursor = end;
  }
  return output + transform(line.slice(cursor));
}

function expandSourceMarkdownLinks(text) {
  // Parse the destination to retain balanced parentheses and URL query strings.
  // A visible label plus an angle-bracket URL avoids relying on masked-link
  // rendering for preview suppression.
  let output = '', cursor = 0;
  for (const match of text.matchAll(/!?\[([^\]\n]*)\]\(\s*/g)) {
    if (match.index < cursor) continue;
    const start = match.index + match[0].length;
    const angled = text[start] === '<';
    const urlStart = start + Number(angled);
    if (!/^(?:https?:\/\/|www\.)/i.test(text.slice(urlStart))) continue;
    let end = urlStart, depth = 0;
    for (; end < text.length; end++) {
      const ch = text[end];
      if (/\s/.test(ch) || ch === '<' || ch === '>') break;
      if (!angled && ch === ')') {
        if (depth === 0) break;
        depth--;
      } else if (!angled && ch === '(') depth++;
    }
    if (depth !== 0 || (angled && text[end] !== '>')) continue;
    const tail = text.slice(end + Number(angled)).match(/^\s*(?:(?:"[^"\n]*"|'[^'\n]*')\s*)?\)/);
    if (!tail) continue;
    const url = text.slice(urlStart, end);
    const label = match[1].trim();
    output += text.slice(cursor, match.index) + (label && label !== url ? label + ' — ' : '') + '<' + (url.startsWith('www.') ? 'https://' : '') + url + '>';
    cursor = end + Number(angled) + tail[0].length;
  }
  return output + text.slice(cursor);
}

function wrapBareSourceUrls(text) {
  return text.replace(/<?(?:https?:\/\/|www\.)[^\s<>"'\x60]+>?/gi, (token, offset, original) => {
    if (token.startsWith('<') && token.endsWith('>')) return token;
    // Do not damage a malformed/unrecognized Markdown destination.
    if (/\]\(\s*$/.test(original.slice(0, offset))) return token;
    let url = token, suffix = '';
    while (/[.,;!?。！？，；…]$/.test(url)) {
      suffix = url.slice(-1) + suffix;
      url = url.slice(0, -1);
    }
    for (const [open, close] of [['(', ')'], ['[', ']']]) {
      while (url.endsWith(close) && url.split(close).length > url.split(open).length) {
        suffix = close + suffix;
        url = url.slice(0, -1);
      }
    }
    if (!url || url.startsWith('<')) return token;
    return '<' + (/^www\./i.test(url) ? 'https://' : '') + url + '>' + suffix;
  });
}

function suppressSourceUrlPreviews(line) {
  return mapOutsideInlineCode(line, text => wrapBareSourceUrls(expandSourceMarkdownLinks(text)));
}
