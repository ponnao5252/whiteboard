import { useState } from 'react';
import { Whiteboard } from './components/Whiteboard';

function generateRoomId() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function App() {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');

  const joinRoom = (id: string) => {
    const normalized = id.trim().toUpperCase();
    if (normalized) setRoomId(normalized);
  };

  const createRoom = () => {
    joinRoom(generateRoomId());
  };

  if (roomId) {
    return (
      <div className="app">
        <header className="app-header">
          <h1 className="app-title">WhiteBoard</h1>
          <div className="room-info">
            <span className="room-label">ルームID:</span>
            <span className="room-id">{roomId}</span>
            <button
              className="copy-btn"
              onClick={() => navigator.clipboard.writeText(roomId)}
              title="コピー"
            >
              コピー
            </button>
          </div>
          <button className="leave-btn" onClick={() => setRoomId(null)}>
            退出
          </button>
        </header>
        <Whiteboard roomId={roomId} />
      </div>
    );
  }

  return (
    <div className="landing">
      <div className="landing-card">
        <h1 className="landing-title">WhiteBoard</h1>
        <p className="landing-subtitle">リアルタイム共同ホワイトボード</p>

        <button className="btn btn-primary" onClick={createRoom}>
          新しいボードを作成
        </button>

        <div className="divider">
          <span>または</span>
        </div>

        <div className="join-form">
          <input
            type="text"
            placeholder="ルームIDを入力"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && joinRoom(inputValue)}
            className="room-input"
            maxLength={6}
          />
          <button
            className="btn btn-secondary"
            onClick={() => joinRoom(inputValue)}
            disabled={!inputValue.trim()}
          >
            参加
          </button>
        </div>
      </div>
    </div>
  );
}
