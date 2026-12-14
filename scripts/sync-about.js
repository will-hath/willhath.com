const fs = require('fs');
const path = require('path');
const marked = require('marked');

// Define paths
const markdownPath = path.join("/Users/willhathaway/Library/Mobile Documents/iCloud~md~obsidian/Documents/My *Mac* Life/willhath.com/about.md");
const outputPath = path.join(__dirname, '..', 'src', 'app', 'about', 'getContent.ts');

// Read and convert markdown
const markdownContent = fs.readFileSync(markdownPath, 'utf-8');
// Preserve Obsidian line breaks in Contact without changing other sections.
const tokens = marked.lexer(markdownContent);
const contactLexer = new marked.Lexer({ ...marked.defaults, gfm: true, breaks: true });
contactLexer.tokens.links = tokens.links;

let inContact = false;
for (const token of tokens) {
  if (token.type === 'heading') {
    inContact = token.text.trim().toLowerCase() === 'contact';
  } else if (inContact && token.type === 'paragraph') {
    token.tokens = contactLexer.inlineTokens(token.text);
  } else if (inContact && token.type === 'list' && !token.ordered &&
    token.items.every(item => !item.task && item.tokens.length === 1 &&
      ['text', 'paragraph'].includes(item.tokens[0].type))) {
    // A simple Contact list is a set of lines, not a bulleted list.
    token.type = 'paragraph';
    token.tokens = token.items.flatMap((item, index) => [
      ...(index === 0 ? [] : [{ type: 'br', raw: '\n' }]),
      ...contactLexer.inlineTokens(item.text),
    ]);
  }
}

const htmlContent = marked.parser(tokens);

// Escape backticks and handle LaTeX backslashes
const escapedContent = htmlContent
  .replace(/`/g, '\\`')  // Escape backticks
  .replace(/\\/g, '\\\\');  // Double escape backslashes for LaTeX

// Create the TypeScript content
const tsContent = `
export function getAboutContent() {
  return \`${escapedContent}\`;
}
`;

// Write the file
fs.writeFileSync(outputPath, tsContent);

console.log('Successfully updated about content');