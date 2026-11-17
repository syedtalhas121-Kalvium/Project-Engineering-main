import React, { useState } from 'react';

const MissionCard = React.memo(({ mission, onDelete, style }) => {
  const [showCrew, setShowCrew] = useState(false);

  return (
    <div style={style} className="mission-card card">
      <div className="card-banner">
        <div className="banner-overlay"></div>
        <span className="rocket-tag">{mission.rocket}</span>
        <h3 className="card-title">{mission.name}</h3>
      </div>

      <div className="card-content">
        <p className="mission-date">
          {new Date(mission.launchDate).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
        </p>

        <p className="mission-desc">
          Mission manifest indexed for rapid reconnaissance.
        </p>

        <div className="card-actions">
          <div className="action-row">
            <button
              type="button"
              onClick={() => setShowCrew((visible) => !visible)}
              className="btn btn-secondary"
            >
              {showCrew ? 'DISMISS ROSTER' : 'ACCESS CREW'}
            </button>
            <button
              type="button"
              onClick={() => onDelete(mission.id)}
              className="btn btn-danger"
            >
              ABORT
            </button>
          </div>

          {showCrew && (
            <div className="crew-section">
              <span className="crew-label">Active Personnel</span>
              {mission.crew?.length ? (
                <div className="crew-grid">
                  {mission.crew.map((member) => (
                    <div key={member.id ?? `${member.name}-${member.role}`} className="crew-item">
                      <span className="crew-name">{member.name}</span>
                      <span className="crew-role">{member.role}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="crew-role">Crew details load on the mission detail view.</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default MissionCard;
