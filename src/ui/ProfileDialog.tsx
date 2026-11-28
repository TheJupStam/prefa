import { useState } from 'react';
import type { Dict } from './i18n';
import { AVATARS, MAX_NAME, cleanName, type Opponent, type Profile } from './players';

export function ProfileDialog({
  d,
  initial,
  opponents,
  onReroll,
  onSave,
  onCancel,
}: {
  d: Dict;
  initial: Profile;
  /** Shown (with a re-roll button) only when starting a fresh game. */
  opponents?: [Opponent, Opponent];
  onReroll?: () => void;
  onSave: (p: Profile) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [avatar, setAvatar] = useState(initial.avatar);
  const final = cleanName(name) || d.you;

  return (
    <div className="modal" onClick={onCancel}>
      <form
        className="modal-body profile"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name: final, avatar });
        }}
      >
        <h2>{onCancel ? d.editPlayer : d.welcome}</h2>

        <label className="field">
          <span>{d.yourName}</span>
          <input value={name} maxLength={MAX_NAME} autoFocus placeholder={d.you} onChange={(e) => setName(e.target.value)} />
        </label>

        <div className="field">
          <span>{d.chooseAvatar}</span>
          <div className="avatars">
            {AVATARS.map((a) => (
              <button type="button" key={a} className={a === avatar ? 'on' : ''} onClick={() => setAvatar(a)} aria-label={a}>
                {a}
              </button>
            ))}
          </div>
        </div>

        {opponents && (
          <div className="field">
            <span>{d.opponents}</span>
            <div className="opps">
              {opponents.map((o) => (
                <span key={o.name} className="chip">
                  {o.avatar} {o.name}
                </span>
              ))}
              {onReroll && (
                <button type="button" className="ghost" onClick={onReroll}>
                  🎲 {d.newOpponents}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="actions">
          <button type="submit" className="primary">
            {onCancel ? d.save : d.startGame}
          </button>
          {onCancel && (
            <button type="button" onClick={onCancel}>
              {d.close}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
