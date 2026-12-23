import { Link, Navigate } from 'react-router-dom';
import { Check, Mic, Pin, RotateCcw } from 'lucide-react';
import Logo from '../components/Logo';
import Notepad from '../components/Notepad';
import TryBoard from '../components/TryBoard';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { APP_NAME } from '../utils/app';

function Feature({ title, text, color, children }) {
  return (
    <article>
      <div className={`demo color-${color}`} aria-hidden="true">
        {children}
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  usePageTitle('');
  if (user) return <Navigate to="/notes" replace />;

  return (
    <div className="landing">
      <section className="hero">
        <header>
          <Logo />
          <Link to="/login" className="button light">
            Log in
          </Link>
        </header>
        <div className="hero-body">
          <div>
            <h1>Catch the thought before it runs off</h1>
            <p>
              Notes, checklists and half-finished ideas in one colourful place. Khayal means
              &ldquo;thought&rdquo; in Urdu.
            </p>
            <Link to="/register" className="button dark">
              Start writing
            </Link>
          </div>
          <div className="hero-art">
            <svg className="scribble" viewBox="0 0 600 200" aria-hidden="true">
              <path d="M10 150 C90 20 150 20 150 100 S70 180 90 90 S260 20 290 110 S200 180 230 90 S420 30 440 120 S360 180 390 90 S520 60 590 130" />
            </svg>
            <Notepad withPencil />
          </div>
        </div>
      </section>

      <section className="try-section">
        <h2>Go on, stick one up</h2>
        <TryBoard />
      </section>

      <section className="details">
        <h2>Small things you will miss anywhere else</h2>
        <div>
          <Feature
            color="lilac"
            title="Say it out loud"
            text="Press the microphone and talk, in English or in Urdu. Your words become the note."
          >
            <p className="demo-voice">
              <Mic />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </p>
            <p className="demo-urdu" lang="ur" dir="rtl">
              کل صبح علی کو فون کرنا ہے
            </p>
          </Feature>
          <Feature
            color="mint"
            title="Spread it out"
            text="Drag your notes around a board like paper on a desk. They stay where you leave them."
          >
            <div className="demo-stickies">
              <i className="color-sun" />
              <i className="color-coral" />
              <i className="color-lilac" />
            </div>
          </Feature>
          <Feature
            color="paper"
            title="Two windows, one notebook"
            text="Change something on one screen and watch it change on the other."
          >
            <div className="demo-windows">
              <span>
                <i />
              </span>
              <span>
                <i />
              </span>
            </div>
          </Feature>
          <Feature
            color="sky"
            title="Tick things off"
            text="Put a checklist inside any note, or use the to-do list on your dashboard."
          >
            <p className="demo-row">
              <Check /> Book the train
            </p>
            <p className="demo-row">
              <Check /> Pack a charger
            </p>
            <p className="demo-row open">
              <span /> Water the plants
            </p>
          </Feature>
          <Feature
            color="sun"
            title="Keep it close"
            text="Pin what matters, sort the rest by category, and search inside every note."
          >
            <Pin className="demo-pin" />
            <p className="demo-title">Exam week</p>
            <p>Pinned notes stay at the top.</p>
          </Feature>
          <Feature
            color="coral"
            title="Change your mind"
            text="Deleted notes wait in the trash until you remove them for good."
          >
            <p className="demo-title">Moved to trash</p>
            <p className="demo-undo">
              <RotateCcw /> Undo
            </p>
          </Feature>
        </div>
      </section>

      <footer className="landing-foot">
        <p>Your next idea needs somewhere to land.</p>
        <Link to="/register" className="button dark">
          Create an account
        </Link>
        <small>{APP_NAME}, a notes app built with React, Express and MySQL</small>
      </footer>
    </div>
  );
}
