import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import './App.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';
const GEBURTSTAG = new Date('2026-10-06T00:00:00');

function useCountdown() {
  const [remaining, setRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const diff = GEBURTSTAG - now;
      if (diff <= 0) {
        setRemaining({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setRemaining({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000)
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return remaining;
}

function App() {
  const [votes, setVotes] = useState({ maedchen: 0, junge: 0 });
  const [quoten, setQuoten] = useState({ maedchen: 0, junge: 0, gesamt: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [voted, setVoted] = useState(null);
  const countdown = useCountdown();

  useEffect(() => {
    fetch(`${API_URL}/api/votes`)
      .then((res) => res.json())
      .then((data) => {
        setVotes(data.votes);
        setQuoten(data.quoten);
      })
      .catch(() => setError('Backend nicht erreichbar'))
      .finally(() => setLoading(false));

    const socket = io(API_URL);
    socket.on('votes-update', (data) => {
      setVotes(data.votes);
      setQuoten(data.quoten);
    });
    return () => socket.disconnect();
  }, []);

  const handleVote = async (choice) => {
    if (voted) return;
    try {
      const res = await fetch(`${API_URL}/api/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice })
      });
      const data = await res.json();
      setVotes(data.votes);
      setQuoten(data.quoten);
      setVoted(choice);
    } catch {
      setError('Abstimmung fehlgeschlagen');
    }
  };

  if (loading) return (
    <div className="app">
      <div className="loading">
        <div className="loader" />
        <p>Lade Abstimmung...</p>
      </div>
    </div>
  );
  if (error) return (
    <div className="app">
      <div className="error">
        <span className="error-icon">⚠️</span>
        <p>{error}</p>
        <small>Starte das Backend mit: npm run server</small>
      </div>
    </div>
  );

  return (
    <div className="app">
      <header className="hero">
        <span className="hero-emoji">👶</span>
        <h1>Mädchen oder Junge?</h1>
        <p className="subtitle">Abstimmung für das Baby – Geburtstermin am 6. Oktober 2026</p>
      </header>

      <section className="countdown-section">
        <p className="countdown-label">Noch bis zur Geburt</p>
        <div className="countdown">
          <div className="countdown-item">
            <span className="countdown-value">{countdown.days}</span>
            <span className="countdown-unit">Tage</span>
          </div>
          <div className="countdown-sep">:</div>
          <div className="countdown-item">
            <span className="countdown-value">{String(countdown.hours).padStart(2, '0')}</span>
            <span className="countdown-unit">Std</span>
          </div>
          <div className="countdown-sep">:</div>
          <div className="countdown-item">
            <span className="countdown-value">{String(countdown.minutes).padStart(2, '0')}</span>
            <span className="countdown-unit">Min</span>
          </div>
          <div className="countdown-sep">:</div>
          <div className="countdown-item">
            <span className="countdown-value">{String(countdown.seconds).padStart(2, '0')}</span>
            <span className="countdown-unit">Sek</span>
          </div>
        </div>
      </section>

      <section className="vote-section">
        <h2>Was denkst du?</h2>
        <div className="vote-buttons">
          <button
            className={`vote-btn maedchen ${voted === 'maedchen' ? 'voted' : ''} ${voted && voted !== 'maedchen' ? 'disabled' : ''}`}
            onClick={() => handleVote('maedchen')}
            disabled={!!voted}
          >
            <span className="vote-emoji">👧</span>
            <span className="vote-label">Mädchen</span>
          </button>
          <button
            className={`vote-btn junge ${voted === 'junge' ? 'voted' : ''} ${voted && voted !== 'junge' ? 'disabled' : ''}`}
            onClick={() => handleVote('junge')}
            disabled={!!voted}
          >
            <span className="vote-emoji">👦</span>
            <span className="vote-label">Junge</span>
          </button>
        </div>
        {voted && <p className="voted-feedback">Danke für deine Stimme! 🎉</p>}
      </section>

      <section className="results-section">
        <h2>Live-Umfrage</h2>
        <div className="results-card">
          <div className="bar-container">
            <div className="bar maedchen" style={{ width: `${quoten.maedchen}%` }} />
            <div className="bar junge" style={{ width: `${quoten.junge}%` }} />
          </div>
          <div className="stats">
            <div className="stat-row maedchen">
              <span className="stat-label">👧 Mädchen</span>
              <span className="stat-value">{quoten.maedchen}%</span>
              <span className="stat-count">({votes.maedchen} Stimmen)</span>
            </div>
            <div className="stat-row junge">
              <span className="stat-label">👦 Junge</span>
              <span className="stat-value">{quoten.junge}%</span>
              <span className="stat-count">({votes.junge} Stimmen)</span>
            </div>
          </div>
          <p className="total">Gesamt: {quoten.gesamt} Stimmen</p>
        </div>
      </section>
    </div>
  );
}

export default App;
