// Minimal YAML parser covering the subset used by dialogos.yaml:
// nested mappings, sequences (of scalars or mappings), quoted and bare scalars,
// numbers, booleans, null and `#` comments. Indentation-based, no anchors,
// no flow collections, no multi-line block scalars.

export function parseYaml(source) {
  const lines = [];

  source.split(/\r?\n/).forEach((raw, index) => {
    const stripped = stripComment(raw);
    if (!stripped.trim()) return;
    lines.push({
      indent: stripped.match(/^ */)[0].length,
      text: stripped.trim(),
      line: index + 1,
    });
  });

  if (lines.length === 0) return {};

  const [value] = parseBlock(lines, 0, lines[0].indent);
  return value;
}

// Removes a trailing `# comment`, ignoring `#` that sits inside a quoted string.
function stripComment(raw) {
  let quote = null;

  for (let i = 0; i < raw.length; i++) {
    const char = raw[i];

    if (quote) {
      if (char === '\\' && quote === '"') i++;
      else if (char === quote) quote = null;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (char === '#' && (i === 0 || /\s/.test(raw[i - 1]))) {
      return raw.slice(0, i);
    }
  }

  return raw;
}

function isSequenceItem(text) {
  return /^-(\s|$)/.test(text);
}

function parseBlock(lines, index, indent) {
  return isSequenceItem(lines[index].text)
    ? parseSequence(lines, index, indent)
    : parseMapping(lines, index, indent);
}

function parseSequence(lines, index, indent) {
  const items = [];

  while (index < lines.length && lines[index].indent === indent && isSequenceItem(lines[index].text)) {
    const current = lines[index];
    const rest = current.text.slice(1).trim();

    if (rest === '') {
      // `-` alone: the item is the indented block underneath it.
      index += 1;
      if (index < lines.length && lines[index].indent > indent) {
        const [value, next] = parseBlock(lines, index, lines[index].indent);
        items.push(value);
        index = next;
      } else {
        items.push(null);
      }
      continue;
    }

    if (isMappingLine(rest)) {
      // `- key: value`: the dash and its continuation lines form one mapping.
      // Re-index the inline part as a virtual line so parseMapping sees a
      // regular block starting at the column where the key actually begins.
      const contentIndent = indent + current.text.indexOf(rest);
      const block = [{ indent: contentIndent, text: rest, line: current.line }];

      let cursor = index + 1;
      while (cursor < lines.length && lines[cursor].indent >= contentIndent) {
        block.push(lines[cursor]);
        cursor += 1;
      }

      const [value] = parseMapping(block, 0, contentIndent);
      items.push(value);
      index = cursor;
      continue;
    }

    items.push(parseScalar(rest, current.line));
    index += 1;
  }

  return [items, index];
}

const MAPPING_LINE = /^("[^"]*"|'[^']*'|[^:#]+?)\s*:(?:\s+(.*))?$/;

function isMappingLine(text) {
  return MAPPING_LINE.test(text);
}

function parseMapping(lines, index, indent) {
  const result = {};

  while (index < lines.length && lines[index].indent === indent) {
    const current = lines[index];

    if (isSequenceItem(current.text)) {
      throw new SyntaxError(`Línea ${current.line}: elemento de lista sin clave que lo contenga.`);
    }

    const match = current.text.match(MAPPING_LINE);
    if (!match) {
      throw new SyntaxError(`Línea ${current.line}: se esperaba "clave: valor" y se encontró "${current.text}".`);
    }

    const key = unquote(match[1].trim());
    const inline = (match[2] || '').trim();
    index += 1;

    if (inline !== '') {
      result[key] = parseScalar(inline, current.line);
      continue;
    }

    if (index < lines.length && lines[index].indent > indent) {
      const [value, next] = parseBlock(lines, index, lines[index].indent);
      result[key] = value;
      index = next;
      continue;
    }

    // A sequence may sit at the same indentation as its key.
    if (index < lines.length && lines[index].indent === indent && isSequenceItem(lines[index].text)) {
      const [value, next] = parseSequence(lines, index, indent);
      result[key] = value;
      index = next;
      continue;
    }

    result[key] = null;
  }

  return [result, index];
}

function unquote(text) {
  if (text.length >= 2 && text[0] === '"' && text[text.length - 1] === '"') {
    return text.slice(1, -1);
  }
  if (text.length >= 2 && text[0] === "'" && text[text.length - 1] === "'") {
    return text.slice(1, -1).replace(/''/g, "'");
  }
  return text;
}

function parseScalar(text, line) {
  if (text[0] === '"') {
    if (text.length < 2 || text[text.length - 1] !== '"') {
      throw new SyntaxError(`Línea ${line}: comillas dobles sin cerrar.`);
    }
    return unescapeDouble(text.slice(1, -1));
  }

  if (text[0] === "'") {
    if (text.length < 2 || text[text.length - 1] !== "'") {
      throw new SyntaxError(`Línea ${line}: comillas simples sin cerrar.`);
    }
    return text.slice(1, -1).replace(/''/g, "'");
  }

  if (text === 'true' || text === 'false') return text === 'true';
  if (text === 'null' || text === '~') return null;
  if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(text)) return Number(text);

  return text;
}

const ESCAPES = { n: '\n', t: '\t', r: '\r', '"': '"', "'": "'", '\\': '\\', '0': '\0' };

function unescapeDouble(text) {
  return text.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (match, code) => {
    if (code[0] === 'u') return String.fromCharCode(parseInt(code.slice(1), 16));
    return code in ESCAPES ? ESCAPES[code] : code;
  });
}
