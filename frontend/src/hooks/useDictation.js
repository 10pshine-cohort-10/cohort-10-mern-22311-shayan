import { useEffect, useRef, useState } from 'react';

// Built into Chrome, Edge and Safari. Firefox does not have it.
const getRecognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;

const ERROR_TEXT = {
  'not-allowed': 'Allow the microphone in your browser to use voice typing.',
  'audio-capture': 'No microphone was found.',
  network: 'Voice typing needs an internet connection.',
};

// Turns speech into text. "onText" gets each finished sentence, and "heard" holds
// the words that the browser is still thinking about.
export default function useDictation(onText) {
  const recognition = useRef(null);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [error, setError] = useState('');

  useEffect(() => () => recognition.current?.abort(), []);

  const start = (language) => {
    const Recognition = getRecognition();
    const session = new Recognition();
    session.lang = language;
    session.continuous = true;
    session.interimResults = true;

    session.onresult = (event) => {
      const results = Array.from(event.results).slice(event.resultIndex);
      const textOf = (result) => result[0].transcript;
      results.filter((result) => result.isFinal).forEach((result) => onText(textOf(result)));
      setHeard(
        results
          .filter((result) => !result.isFinal)
          .map(textOf)
          .join(' ')
      );
    };
    session.onerror = (event) => setError(ERROR_TEXT[event.error] || '');
    session.onend = () => {
      setListening(false);
      setHeard('');
    };

    session.start();
    recognition.current = session;
    setError('');
    setListening(true);
  };

  const stop = () => recognition.current?.stop();

  return { supported: Boolean(getRecognition()), listening, heard, error, start, stop };
}
