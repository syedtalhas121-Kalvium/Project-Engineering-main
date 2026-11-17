import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import MissionList from '../components/MissionList';

const MISSIONS_ENDPOINT = 'http://localhost:3001/api/missions?page=1&limit=200';

const MissionsPage = () => {
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const fetchMissions = async () => {
      try {
        const response = await axios.get(MISSIONS_ENDPOINT, {
          signal: controller.signal,
        });
        setMissions(response.data.data);
      } catch (error) {
        if (!axios.isCancel(error)) {
          console.error('Error fetching missions:', error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchMissions();

    return () => controller.abort();
  }, []);

  const handleDelete = useCallback((id) => {
    setMissions((currentMissions) => currentMissions.filter((mission) => mission.id !== id));
  }, []);

  return (
    <div className="container">
      <header className="header">
        <h1 className="title">Space Mission Logs</h1>
        <p className="subtitle">Real-time telemetry and mission catalog</p>
      </header>

      {loading ? (
        <div className="loader" role="status" aria-label="Loading missions">
          <div className="spinner"></div>
        </div>
      ) : (
        <MissionList missions={missions} onDelete={handleDelete} />
      )}
    </div>
  );
};

export default MissionsPage;
