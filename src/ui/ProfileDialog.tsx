import { useState } from 'react';
import type { Dict } from './i18n';
import { AVATARS, MAX_NAME, cleanName, type Opponent, type Profile } from './players';

export type DialogMode = 'welcome' | 'newgame' | 'edit';

export function ProfileDialog({
  d,
  mode,
  initial,
  controlBoth,
  opponents,
  onReroll,
  onSave,
  onCancel,
}: {
  d: Dict;
  mode: DialogMode;
  initial: Profile;
  controlBoth: boolean;
  /** Shown (with a re-roll button) when starting a game. */
  opponents?: [Opponent, Opponent];
  onReroll?: () => void;
  onSave: (p: Profile, controlBoth: boolean) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [both, setBoth] = useState(controlBoth);
  const final = cleanName(name) || d.you;
  const title = mode === 'edit' ? d.editPlayer : mode === 'newgame' ? d.newGame : d.welcome;

  return (
    <div className="modal" onClick={onCancel}>
      <form
        className="modal-body profile"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name: final, avatar }, both);
        }}
      >
        <h2>{title}</h2>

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

        {mode !== 'edit' && opponents && (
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

        {mode !== 'edit' && (
          <label className="field toggle-field">
            <span className="tf-text">
              <b>{d.controlBoth}</b>
              <small>{d.controlBothHint}</small>
            </span>
            <input type="checkbox" checked={both} onChange={(e) => setBoth(e.target.checked)} />
          </label>
        )}

        <div className="actions">
          <button type="submit" className="primary">
            {mode === 'edit' ? d.save : d.startGame}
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
