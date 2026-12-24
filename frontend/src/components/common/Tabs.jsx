import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

export function Tabs({ tabs, defaultTab, paramName = 'tab', activeTab: controlledTab, onTabChange }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabRefs = useRef([]);

  const validIds = tabs.map((t) => t.id);
  const urlTab = searchParams.get(paramName);
  const activeTab =
    controlledTab || (validIds.includes(urlTab) ? urlTab : defaultTab || validIds[0]);

  function selectTab(id, focusIndex = null) {
    if (onTabChange) {
      onTabChange(id);
    } else {
      const next = new URLSearchParams(searchParams);
      next.set(paramName, id);
      setSearchParams(next, { replace: true });
    }
    if (focusIndex !== null) {
      tabRefs.current[focusIndex]?.focus();
    }
  }

  function handleKeyDown(e, index) {
    const last = tabs.length - 1;
    let nextIndex = null;

    if (e.key === 'ArrowRight') nextIndex = index === last ? 0 : index + 1;
    else if (e.key === 'ArrowLeft') nextIndex = index === 0 ? last : index - 1;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = last;

    if (nextIndex !== null) {
      e.preventDefault();
      selectTab(tabs[nextIndex].id, nextIndex);
    }
  }

  const currentTabObj = tabs.find((t) => t.id === activeTab) || tabs[0];

  return (
    <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
      <div className="tabs-bar" role="tablist" aria-label="Match Centre tabs">
        {tabs.map((tab, idx) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={`kb-chip${selected ? '' : ''}`}
              aria-pressed={selected}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              style={
                selected
                  ? { background: 'var(--accent)', color: '#0b0b0d', borderColor: 'var(--accent)' }
                  : undefined
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${currentTabObj.id}`}
        aria-labelledby={`tab-${currentTabObj.id}`}
      >
        {currentTabObj.content}
      </div>
    </div>
  );
}
