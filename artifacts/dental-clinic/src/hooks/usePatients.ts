import { useState, useEffect, useCallback } from 'react';
import { getPatients, createPatient, updatePatient, deletePatient } from '../firebase/firestoreService';
import type { Patient } from '../types';

export function usePatients(clinicId: string | null) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPatients = useCallback(async () => {
    if (!clinicId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getPatients(clinicId);
      setPatients(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load patients');
    } finally {
      setLoading(false);
    }
  }, [clinicId]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const addPatient = useCallback(
    async (data: Omit<Patient, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = await createPatient(data);
      await fetchPatients();
      return id;
    },
    [fetchPatients]
  );

  const editPatient = useCallback(
    async (id: string, data: Partial<Patient>) => {
      await updatePatient(id, data);
      await fetchPatients();
    },
    [fetchPatients]
  );

  const removePatient = useCallback(
    async (id: string) => {
      await deletePatient(id);
      setPatients((prev) => prev.filter((p) => p.id !== id));
    },
    []
  );

  return { patients, loading, error, refetch: fetchPatients, addPatient, editPatient, removePatient };
}
