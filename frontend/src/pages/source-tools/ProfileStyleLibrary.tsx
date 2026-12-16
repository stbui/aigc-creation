import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  PRO_STYLE_CATEGORIES,
  PRO_STYLE_GENDERS,
  PRO_STYLES,
  type ProStyle,
} from './pro-styles';

type CategoryKey = (typeof PRO_STYLE_CATEGORIES)[number]['key'];
type GenderKey = (typeof PRO_STYLE_GENDERS)[number]['key'];

function matchesStyle(item: ProStyle, category: CategoryKey, gender: GenderKey) {
  const categoryMatch = category === 'all' || item.cat === category;
  const genderMatch = gender === 'all' || item.gender === gender || item.gender === 'u';
  return categoryMatch && genderMatch;
}

export function ProfileStyleLibrary({
  selected,
  onChange,
  onClose,
}: {
  selected: string[];
  onChange: (value: string[]) => void;
  onClose: () => void;
}) {
  const [category, setCategory] = useState<CategoryKey>('all');
  const [gender, setGender] = useState<GenderKey>('all');
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onCloseRef.current();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      const fallback = document.querySelector<HTMLElement>('[data-profile-style-opener]');
      if (opener?.isConnected) opener.focus();
      else fallback?.focus();
    };
  }, []);

  const filtered = useMemo(
    () => PRO_STYLES.filter((item) => matchesStyle(item, category, gender)),
    [category, gender],
  );
  const toggle = (value: string) => {
    onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  };

  return (
    <section className="profile-style-library" aria-label="形象风格库" data-testid="profile-style-library">
      <header className="profile-style-library-head">
        <div className="profile-style-library-title">
          <h3>形象风格库</h3>
          <span className="profile-style-library-count" aria-live="polite">已选 {selected.length}</span>
        </div>
        <button ref={closeRef} type="button" className="profile-style-library-close" aria-label="关闭" onClick={onClose}>
          <X aria-hidden="true" />
        </button>
      </header>

      <div className="profile-style-library-filters">
        <div className="profile-style-chips" role="group" aria-label="风格分类">
          {PRO_STYLE_CATEGORIES.map((item) => (
            <button
              type="button"
              key={item.key}
              className={category === item.key ? 'is-active' : ''}
              aria-pressed={category === item.key}
              onClick={() => setCategory(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="profile-style-chips" role="group" aria-label="适用人群">
          {PRO_STYLE_GENDERS.map((item) => (
            <button
              type="button"
              key={item.key}
              className={gender === item.key ? 'is-active' : ''}
              aria-pressed={gender === item.key}
              onClick={() => setGender(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="profile-style-library-body">
        {filtered.length === 0 ? (
          <p className="profile-style-library-empty">该分类下暂无内容</p>
        ) : (
          <ul className="profile-style-grid" aria-label="形象风格选项">
            {filtered.map((item) => {
              const active = selected.includes(item.value);
              return (
                <li key={item.value}>
                  <button
                    type="button"
                    className={`profile-style-card ${active ? 'is-selected' : ''}`}
                    aria-pressed={active}
                    aria-label={item.label}
                    onClick={() => toggle(item.value)}
                  >
                    <span className="profile-style-card-cover">
                      <img src={item.thumb} alt="" loading="lazy" />
                      {active && <span className="profile-style-card-check" aria-hidden="true"><Check /></span>}
                    </span>
                    <span className="profile-style-card-name">{item.label}</span>
                    <span className="profile-style-card-tag">{item.tag}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <footer className="profile-style-library-foot">
        <button
          type="button"
          className="profile-style-library-clear"
          disabled={selected.length === 0}
          onClick={() => onChange([])}
        >
          清空已选
        </button>
        <button type="button" className="profile-style-library-done" onClick={onClose}>
          {selected.length > 0 ? `完成（${selected.length}）` : '完成'}
        </button>
      </footer>
    </section>
  );
}
