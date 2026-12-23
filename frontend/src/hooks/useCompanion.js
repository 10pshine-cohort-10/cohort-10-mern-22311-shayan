import { useEffect, useState } from 'react';
import { questionAt } from '../utils/questions';

const REMARK_TIME = 6000;

// What the companion says right now. "remark" is null when it has nothing special to say.
export default function useCompanion() {
  const [remark, setRemark] = useState(null);
  const [asked, setAsked] = useState(0);

  // A remark goes away after a while, but a question waits for an answer
  useEffect(() => {
    if (!remark || remark.isQuestion) return undefined;
    const timer = setTimeout(() => setRemark(null), REMARK_TIME);
    return () => clearTimeout(timer);
  }, [remark]);

  // Every remark gets its own id, so saying the same thing twice still counts as new
  const say = (text, isQuestion = false) =>
    setRemark((current) => ({ id: (current?.id ?? 0) + 1, text, isQuestion }));

  const ask = () => {
    say(questionAt(asked), true);
    setAsked(asked + 1);
  };

  return { remark, say, ask };
}
