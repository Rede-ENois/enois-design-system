import type { CodeTokenKind } from "../../types/lib/rich-text/code-token-kind.js";
import type { CodeToken } from "../../types/lib/rich-text/code-token.js";
import type { HighlightRule } from "../../types/lib/rich-text/highlight-rule.js";
import type { LanguageDef } from "../../types/lib/rich-text/language-def.js";

/**
 * Realce sintático sem dependência nenhuma — e sem executar nada.
 *
 * O tokenizador só lê: ele nunca avalia, interpreta ou carrega runtime de linguagem nenhuma. A
 * saída é uma lista de recortes do texto original que, concatenada, reconstitui o código caractere
 * por caractere; quem desenha são elementos React com texto cru (nunca HTML injetado), então o
 * pior caso de um conteúdo malicioso aqui é aparecer como texto — a mesma régua do `RichText`.
 *
 * Uma biblioteca pronta (Highlight.js, Prism) foi avaliada e preterida: o app não tem nenhuma delas
 * hoje, o parser de markdown já é nosso pela mesma razão, e a linguagem que mais precisa de
 * gramática própria (Kof) não existe em pacote nenhum. As regras abaixo são um scanner por posição,
 * na ordem comentário > string > regra da linguagem > identificador > número > operador.
 */
export function highlightCode(code: string, lang?: string | null): CodeToken[] {
  const key = resolveLanguage(lang);
  const def = key ? LANGUAGES[key] : undefined;
  if (!def || code === "") return code === "" ? [] : [{ text: code, kind: "plain" }];

  const tokens: CodeToken[] = [];
  let plain = "";

  const flush = () => {
    if (plain) {
      tokens.push({ text: plain, kind: "plain" });
      plain = "";
    }
  };

  let index = 0;
  while (index < code.length) {
    let matched: { rule: HighlightRule; text: string; end: number } | null = null;
    for (const rule of def.rules) {
      rule.re.lastIndex = index;
      const hit = rule.re.exec(code);
      if (hit && hit[0] !== "") {
        matched = { rule, text: hit[0], end: rule.re.lastIndex };
        break;
      }
    }

    if (!matched) {
      plain += code[index];
      index += 1;
      continue;
    }

    if (matched.rule.kind !== "id") {
      flush();
      tokens.push({ text: matched.text, kind: matched.rule.kind });
      index = matched.end;
      continue;
    }

    const word = def.words?.[matched.text] ?? def.words?.[matched.text.toLowerCase()];
    if (word) {
      flush();
      tokens.push({ text: matched.text, kind: word });
    } else if (def.fold === undefined && isCall(code, matched.end)) {
      // Nome colado numa chamada: sai como função. No SQL isso pintaria cada tabela, por isso ele
      // não usa a regra (`fold` é a marca dele) e as palavras de comando vêm da tabela.
      flush();
      tokens.push({ text: matched.text, kind: "function" });
    } else {
      plain += matched.text;
    }
    index = matched.end;
  }

  flush();
  return tokens;
}

/** Depois do identificador (pulando no máximo um pouco de espaço) vem a abertura de chamada? */
function isCall(code: string, after: number): boolean {
  return /^\s{0,4}\(/.test(code.slice(after, after + 8));
}

const rule = (kind: CodeTokenKind | "id", source: string): HighlightRule => ({
  kind,
  re: new RegExp(source, "y"),
});

// As peças comuns: cada linguagem escolhe as que usa e na ordem em que devem ser tentadas.
const C_SLASH = rule("comment", "//[^\\n]*");
const C_HASH = rule("comment", "#[^\\n]*");
const C_DASH = rule("comment", "--[^\\n]*");
const C_BLOCK = rule("comment", "/\\*[\\s\\S]*?(?:\\*/|$)");
const C_HTML = rule("comment", "<!--[\\s\\S]*?(?:-->|$)");
const C_LUA = rule("comment", "--\\[\\[[\\s\\S]*?(?:\\]\\]|$)");
const S_DOUBLE = rule("string", '"(?:[^"\\\\\\n]|\\\\.)*"?');
const S_SINGLE = rule("string", "'(?:[^'\\\\\\n]|\\\\.)*'?");
const S_SQL = rule("string", "'(?:[^']|'')*'");
const S_TRIPLE = rule("string", "(?:\"\"\"[\\s\\S]*?(?:\"\"\"|$)|'''[\\s\\S]*?(?:'''|$))");
const S_TEMPLATE = rule("string", "`(?:[^`\\\\]|\\\\.)*`?");
const S_LUA = rule("string", "\\[\\[[\\s\\S]*?(?:\\]\\]|$)");
const ID = rule("id", "[A-Za-z_$][A-Za-z0-9_$]*");
const ID_PLAIN = rule("id", "[A-Za-z_][A-Za-z0-9_]*");
const NUMBER = rule(
  "number",
  "0[xXbB][0-9a-fA-F]+(?:[lLuU]|LL|ll)?|\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?[lLuUfFdD]?",
);
const OPERATOR = rule("operator", "[+\\-*/%=<>!&|^~?]+");

/** Tabela de palavras: linhas `papel: palavra palavra ...`. */
function words(spec: string): Record<string, CodeTokenKind> {
  const map: Record<string, CodeTokenKind> = {};
  for (const group of spec.split("\n")) {
    const colon = group.indexOf(":");
    if (colon === -1) continue;
    const kind = group.slice(0, colon).trim() as CodeTokenKind;
    for (const word of group
      .slice(colon + 1)
      .trim()
      .split(/\s+/)) {
      if (word) map[word] = kind;
    }
  }
  return map;
}

const cLike = (extra: string): LanguageDef => ({
  rules: [C_SLASH, C_BLOCK, S_DOUBLE, S_SINGLE, ID, NUMBER, OPERATOR],
  words: words(extra),
});

const LANGUAGES: Record<string, LanguageDef> = {
  java: cLike(`
keyword: abstract assert boolean break byte case catch char class continue default do double else enum extends final float for if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try var void volatile while record sealed permits yield
type: String Integer Long Double Float Boolean Character Byte Short Object List Map Set ArrayList HashMap
literal: true false null`),

  javascript: {
    rules: [C_SLASH, C_BLOCK, S_TEMPLATE, S_DOUBLE, S_SINGLE, ID, NUMBER, OPERATOR],
    words: words(`
keyword: async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch this throw try typeof var void while with yield
type: globalThis window document console Promise Array Object JSON Math Date Symbol RegExp Error
literal: true false null undefined NaN Infinity`),
  },

  typescript: {
    rules: [C_SLASH, C_BLOCK, S_TEMPLATE, S_DOUBLE, S_SINGLE, ID, NUMBER, OPERATOR],
    words: words(`
keyword: abstract as async await break case catch class const continue debugger declare default delete do else enum export extends finally for from function get if implements import in instanceof interface let namespace new of readonly return set static super switch this throw try type typeof var void while with yield satisfies keyof infer
type: any unknown never bigint string number boolean object globalThis window document console Promise Array Object JSON Math Date Symbol RegExp Error
literal: true false null undefined NaN Infinity`),
  },

  python: {
    rules: [C_HASH, S_TRIPLE, S_DOUBLE, S_SINGLE, ID, NUMBER, OPERATOR],
    words: words(`
keyword: and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case
type: str int float list dict set tuple bytes frozenset complex
literal: True False None
builtin: print len range open input map filter zip enumerate super isinstance issubclass round abs sum sorted reversed min max`),
  },

  kotlin: cLike(`
keyword: as break by catch class companion const continue crossinline data do else enum external final finally for fun get if import in infix init inline interface internal lateinit noinline object open operator out override package private protected public return sealed set suspend this throw try typealias val var when while
type: Int Long Double Float Boolean Char String Unit Any List Map Set Array
literal: true false null
builtin: print println printf listOf arrayOf setOf mapOf readLine`),

  go: cLike(`
keyword: break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var
type: int int8 int16 int32 int64 uint uint8 uint32 uint64 uintptr float32 float64 byte rune string bool error
literal: true false nil iota
builtin: make new len cap append copy delete close panic`),

  rust: cLike(`
keyword: as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self static struct super trait type unsafe use where while
type: i8 i16 i32 i64 i128 u8 u16 u32 u64 u128 isize usize f32 f64 bool char str String Vec Option Result Box
literal: true false None Some Ok Err`),

  c: cLike(`
keyword: auto break case const continue default do else enum extern for goto inline register restrict return sizeof static struct switch typedef union volatile while
type: int char void long short float double signed unsigned size_t ptrdiff_t
literal: NULL true false`),

  cpp: cLike(`
keyword: and auto break case catch class const consteval constexpr constinit continue default delete do else enum explicit export extern for friend goto if inline mutable namespace new operator or private protected public register reinterpret_cast return sizeof static static_assert static_cast struct switch template this throw try typedef typeid typename union using virtual volatile while requires concept co_await co_return co_yield final override
type: int char void long short float double signed unsigned size_t string vector map set array pair
literal: NULL true false nullptr`),

  csharp: cLike(`
keyword: abstract as async await base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw try typeof uint ulong unchecked unsafe ushort using var virtual void volatile while async record init
type: String Int32 Int64 Double Single Boolean Char Object List Dictionary Task
literal: true false null`),

  php: {
    rules: [
      C_SLASH,
      C_HASH,
      C_BLOCK,
      S_DOUBLE,
      S_SINGLE,
      rule("builtin", "\\$[A-Za-z_][A-Za-z0-9_]*"),
      ID,
      NUMBER,
      OPERATOR,
    ],
    words: words(`
keyword: abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endfor extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list namespace new or print private protected public require require_once return static switch throw trait try unset use var while xor yield match
type: string int float bool object mixed void iterable
literal: true false null`),
  },

  ruby: {
    rules: [
      C_HASH,
      S_DOUBLE,
      S_SINGLE,
      rule("literal", ":[A-Za-z_]\\w*[?!]?"),
      ID,
      NUMBER,
      OPERATOR,
    ],
    words: words(`
keyword: alias and begin break case class def defined do else elsif end ensure false for if in module next nil not or redo rescue retry return self super then unless until when while yield
literal: true false nil
builtin: puts print p printf require require_relative attr_accessor attr_reader attr_writer lambda proc new`),
  },

  swift: cLike(`
keyword: associatedtype any as async await break case catch class continue default defer do else enum extension fallthrough fileprivate final for func get guard if import in indirect infix init inout internal is lazy let mutating operator optional override private protocol public repeat required return self set some static struct subscript super switch throw throws try typealias where while willSet didSet actor macro
type: Int Double Float Bool String Array Dictionary Set Optional Character
literal: true false nil`),

  sql: {
    rules: [C_DASH, C_BLOCK, S_SQL, S_DOUBLE, S_SINGLE, ID_PLAIN, NUMBER, OPERATOR],
    words: words(`
keyword: select from where insert into values update delete create table drop alter add primary foreign key references index view join inner left right full outer cross on group by order having union intersect except all distinct as and or not null in like ilike between is exists case when then else end count sum avg min max limit offset begin commit rollback savepoint grant revoke with returning set use database schema temporary unique constraint check default auto_increment serial bigincrement integer bigint smallint varchar character text boolean date time timestamp interval float double precision decimal numeric
literal: true false null
type: int integer bigint smallint varchar text boolean date timestamp numeric decimal float double serial`),
    fold: true,
  },

  bash: {
    rules: [
      C_HASH,
      rule("builtin", "\\$\\{?[A-Za-z_][A-Za-z0-9_]*\\}?|\\$[0-9@*#?!]"),
      rule("builtin", "--[A-Za-z][A-Za-z0-9-]*"),
      S_DOUBLE,
      S_SINGLE,
      ID,
      NUMBER,
      OPERATOR,
    ],
    words: words(`
keyword: if then else elif fi for while until do done case esac function in select time coproc local readonly declare export unset shift eval exec trap
literal: true false
builtin: echo cd pwd ls cat grep sed awk cut sort uniq head tail curl wget git npm npx docker kubectl sudo chmod chown mkdir rmdir rm cp mv touch kill ps df du mount systemctl apt yum dnf java node python3`),
  },

  json: {
    rules: [rule("type", '"(?:[^"\\\\]|\\\\.)*"(?=\\s*:)'), S_DOUBLE, ID, NUMBER, OPERATOR],
    words: words("literal: true false null"),
  },

  xml: {
    rules: [
      C_HTML,
      rule("keyword", "</?[A-Za-z][A-Za-z0-9_.:-]*|/?>"),
      rule("type", "[A-Za-z_:][A-Za-z0-9_:.-]*(?=\\s*=)"),
      S_DOUBLE,
      S_SINGLE,
      rule("builtin", "&[A-Za-z#0-9]+;"),
      ID,
      NUMBER,
    ],
  },

  html: {
    rules: [
      C_HTML,
      rule("keyword", "</?[A-Za-z][A-Za-z0-9-]*|/?>"),
      rule("type", "[A-Za-z_:][A-Za-z0-9_:.-]*(?=\\s*=)"),
      S_DOUBLE,
      S_SINGLE,
      rule("builtin", "&[A-Za-z#0-9]+;"),
      ID,
    ],
  },

  css: {
    rules: [
      C_BLOCK,
      rule("keyword", "@[\\w-]+"),
      rule("type", "[A-Za-z-]+(?=\\s*:)"),
      rule("number", "#[0-9a-fA-F]{3,8}\\b"),
      rule(
        "number",
        "-?\\d+(?:\\.\\d+)?(?:px|rem|em|ex|ch|vh|vw|vmin|vmax|s|ms|deg|turn|fr|pt|%)?",
      ),
      S_DOUBLE,
      S_SINGLE,
      ID,
    ],
    words: words("keyword: important"),
  },

  yaml: {
    rules: [
      C_HASH,
      rule("type", "[-\\w.]+(?=\\s*:(?:\\s|$))"),
      rule("builtin", "[&*][A-Za-z_][A-Za-z0-9_-]*"),
      S_DOUBLE,
      S_SINGLE,
      ID,
      NUMBER,
      OPERATOR,
    ],
    words: words("literal: true false null"),
  },

  toml: {
    rules: [
      C_HASH,
      rule("type", "[\\w.-]+(?=\\s*=)"),
      rule("keyword", "\\[\\[?[\\w.-]+\\]?\\]"),
      rule(
        "builtin",
        "\\d{4}-\\d{2}-\\d{2}([T ]\\d{2}:\\d{2}(:\\d{2}(\\.\\d+)?)?(Z|[+-]\\d{2}:\\d{2})?)?",
      ),
      S_DOUBLE,
      S_SINGLE,
      ID,
      NUMBER,
      OPERATOR,
    ],
    words: words("literal: true false"),
  },

  lua: {
    rules: [C_LUA, C_DASH, S_LUA, S_DOUBLE, S_SINGLE, ID, NUMBER, OPERATOR],
    words: words(`
keyword: local function end if then else elseif for while do repeat until return break in and or not goto
literal: true false nil
builtin: print pairs ipairs type tostring tonumber require pcall`),
  },

  scala: cLike(`
keyword: abstract case catch class def do else extends final finally for forSome if implicit import lazy match new object override package private protected return sealed try type val var while with yield given using export
type: Int Long Double Float Boolean Char String Unit Any AnyRef Option List Map Set Vector Either Future
literal: true false null`),

  dart: cLike(`
keyword: abstract as assert async await break case catch class const continue covariant default deferred do dynamic else enum export extension external factory final finally for get if implements import in interface is late library mixin new on operator part required rethrow return set static super switch sync this throw try typedef var void while with yield
type: int double String bool List Map Set Future Stream Object
literal: true false null`),

  markdown: {
    rules: [
      rule("keyword", "#{1,6} [^\\n]*"),
      rule("comment", "`{3,}[^\\n]*"),
      rule("string", "`[^`\\n]+`"),
      rule("builtin", "!?\\[[^\\]\\n]*\\]\\([^)]*\\)"),
      rule("operator", "\\*{1,3}|_{1,3}|~{1,3}"),
      S_DOUBLE,
      ID,
    ],
    words: words("builtin: http https"),
  },

  // Kof: a gramática medida do runtime oficial (Kof 0.8.1), não um disfarce de Java/Kotlin. As
  // declarações não têm palavra-chave (`nome(params) { }`) e os tipos aceitam os apelidos
  // minúsculos do catálogo do runtime. O realce é agnóstico de validade: nomes fora da tabela
  // (`fun`, `fn`, `func`…) saem pintados como qualquer identificador — julgar sintaxe é do
  // runtime, não deste arquivo.
  kof: {
    rules: [C_SLASH, C_BLOCK, S_DOUBLE, S_SINGLE, ID_PLAIN, NUMBER, OPERATOR],
    words: words(`
keyword: var val if else while do for switch case default break continue return try catch finally throw this
type: String Int Long Double Float Bool Char Byte Short Void Any List Map Set int string long double float bool char byte short void
literal: true false null
builtin: print println listOf mapOf setOf arrayOf readLine`),
  },
};

/** Atalhos que as pessoas colam do editor ou do GitHub. */
const ALIASES: Record<string, string> = {
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "javascript",
  node: "javascript",
  nodejs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  python3: "python",
  kt: "kotlin",
  kts: "kotlin",
  golang: "go",
  rs: "rust",
  h: "c",
  "c++": "cpp",
  cxx: "cpp",
  hpp: "cpp",
  "c#": "csharp",
  cs: "csharp",
  rb: "ruby",
  php4: "php",
  php5: "php",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  console: "bash",
  terminal: "bash",
  json5: "json",
  htm: "html",
  xhtml: "html",
  svg: "html",
  xsl: "xml",
  xslt: "xml",
  rss: "xml",
  yml: "yaml",
  md: "markdown",
  mdown: "markdown",
  postgres: "sql",
  postgresql: "sql",
  mysql: "sql",
  mariadb: "sql",
  sqlite: "sql",
  plsql: "sql",
  tsql: "sql",
  kofscript: "kof",
  "kof-script": "kof",
  "text/kof": "kof",
};

/** Normaliza a string de informação da cerca; linguagem desconhecida devolve `undefined` (código puro). */
function resolveLanguage(lang?: string | null): string | undefined {
  const raw = lang?.trim().toLowerCase();
  if (!raw) return undefined;
  const canonical = ALIASES[raw] ?? raw;
  return canonical in LANGUAGES ? canonical : undefined;
}
