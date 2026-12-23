import { useImperativeHandle, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import {
  Bold,
  Code,
  Heading,
  Highlighter,
  Italic,
  List,
  ListChecks,
  ListOrdered,
  Mic,
  Quote,
  Strikethrough,
  Underline,
} from 'lucide-react';
import useDictation from '../hooks/useDictation';

const EXTENSIONS = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false } }),
  Highlight,
  TaskList,
  TaskItem.configure({ nested: true }),
  Placeholder.configure({
    placeholder: 'Start writing. Type [] and a space for a checklist, or # for a heading.',
  }),
];

// Each button: the name Tiptap uses for the format, its icon, and the command it runs
const BUTTONS = [
  { label: 'Bold', name: 'bold', Icon: Bold, run: (c) => c.toggleBold() },
  { label: 'Italic', name: 'italic', Icon: Italic, run: (c) => c.toggleItalic() },
  { label: 'Underline', name: 'underline', Icon: Underline, run: (c) => c.toggleUnderline() },
  { label: 'Strike', name: 'strike', Icon: Strikethrough, run: (c) => c.toggleStrike() },
  { label: 'Highlight', name: 'highlight', Icon: Highlighter, run: (c) => c.toggleHighlight() },
  { label: 'Heading', name: 'heading', Icon: Heading, run: (c) => c.toggleHeading({ level: 2 }) },
  { label: 'Checklist', name: 'taskList', Icon: ListChecks, run: (c) => c.toggleTaskList() },
  { label: 'Bullets', name: 'bulletList', Icon: List, run: (c) => c.toggleBulletList() },
  { label: 'Numbers', name: 'orderedList', Icon: ListOrdered, run: (c) => c.toggleOrderedList() },
  { label: 'Quote', name: 'blockquote', Icon: Quote, run: (c) => c.toggleBlockquote() },
  { label: 'Code', name: 'codeBlock', Icon: Code, run: (c) => c.toggleCodeBlock() },
];

const LANGUAGES = [
  { code: 'en-US', short: 'EN', name: 'English' },
  { code: 'ur-PK', short: 'UR', name: 'Urdu' },
];

// "ref" gives the parent the Tiptap editor itself, to move the cursor or replace the text
export default function RichTextEditor({ ref, initialContent, onChange }) {
  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initialContent,
    editorProps: {
      attributes: { role: 'textbox', 'aria-label': 'Note content', 'aria-multiline': 'true' },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
  });
  useImperativeHandle(ref, () => editor, [editor]);

  // Re-renders the toolbar when the cursor moves into bold text, a list and so on
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      BUTTONS.map((button) => Boolean(current?.isActive(button.name))),
  });

  const [language, setLanguage] = useState(LANGUAGES[0]);
  const { supported, listening, heard, error, start, stop } = useDictation((sentence) => {
    // Leave a space after the word before the cursor
    const before = editor.state.selection.$from.nodeBefore?.text;
    const space = before && !before.endsWith(' ') ? ' ' : '';
    const text = `${space}${sentence.trim()} `;
    editor.chain().focus().insertContent({ type: 'text', text }).run();
  });
  const switchLanguage = () =>
    setLanguage(LANGUAGES.find((option) => option.code !== language.code));

  return (
    <>
      {error && (
        <p className="dictation-error" role="alert">
          {error}
        </p>
      )}
      <EditorContent editor={editor} className="writing" />
      <div className="format-area">
        {listening && <output className="heard">{heard || 'Listening...'}</output>}
        <div className="format-bar" role="toolbar" aria-label="Text format">
          {BUTTONS.map(({ label, Icon, run }, index) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={active?.[index] ?? false}
              // Keeps the cursor in the note when a button is clicked
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(editor.chain().focus()).run()}
            >
              <Icon />
            </button>
          ))}
          {supported && (
            <>
              <button
                type="button"
                className="mic"
                title="Voice typing"
                aria-label="Voice typing"
                aria-pressed={listening}
                onClick={() => (listening ? stop() : start(language.code))}
              >
                <Mic />
              </button>
              <button
                type="button"
                title="Voice typing language"
                aria-label={`Voice typing language: ${language.name}`}
                disabled={listening}
                onClick={switchLanguage}
              >
                {language.short}
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
