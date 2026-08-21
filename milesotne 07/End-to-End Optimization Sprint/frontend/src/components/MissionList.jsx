import React, { useMemo, useState } from 'react';
import MissionCard from './MissionCard';

const CARD_STYLE = { marginBottom: '0' };
const INITIAL_VISIBLE_COUNT = 12;
const LOAD_MORE_INCREMENT = 12;

const MissionList = ({ missions, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);

  const filteredMissions = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return missions
      .filter((mission) => mission.name.toLowerCase().includes(normalizedSearch))
      .sort((a, b) => new Date(b.launchDate) - new Date(a.launchDate));
  }, [missions, searchTerm]);

  const visibleMissions = filteredMissions.slice(0, visibleCount);
  const canLoadMore = visibleCount < filteredMissions.length;

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  };

  return (
    <div className="list-wrapper">
      <div className="search-area">
        <div className="search-box">
          <div className="search-input-wrapper">
            <div className="search-icon">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="ENCRYPTED SEARCH: FREQUENCY SCAN..."
              className="search-input"
              value={searchTerm}
              onChange={handleSearchChange}
              aria-label="Search missions"
            />
          </div>
          <div className="stats-container">
            <div className="stat-item">
              <span className="stat-label">Nodes</span>
              <span className="stat-value">{filteredMissions.length}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mission-grid">
        {visibleMissions.map((mission) => (
          <MissionCard
            key={mission.id}
            mission={mission}
            onDelete={onDelete}
            style={CARD_STYLE}
          />
        ))}
      </div>

      {canLoadMore && (
        <button
          type="button"
          className="load-more-button"
          onClick={() => setVisibleCount((count) => count + LOAD_MORE_INCREMENT)}
        >
          LOAD MORE MISSIONS ({filteredMissions.length - visibleMissions.length} REMAINING)
        </button>
      )}
    </div>
  );
};

export default MissionList;
