import React, { useState } from 'react';
import { api } from '../services/api';
import { CompensationLog, User } from '../types';
import { CalendarIcon, ClockIcon } from './icons';

interface LogCompensationFormProps {
  user: User;
  onLogAdded: (newLog: CompensationLog) => void;
  onCancel: () => void;
}

const LogCompensationForm: React.FC<LogCompensationFormProps> = ({ user, onLogAdded, onCancel }) => {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !startTime || !endTime || !notes) {
      setError('Por favor, complete todos los campos requeridos.');
      return;
    }
    setIsSubmitting(true);
    setError('');

    try {
      // The status is added automatically by the API
      const newCompData = { userId: user.id, date, startTime, endTime, notes };
      const addedLog = await api.addCompensationLog(newCompData);
      onLogAdded(addedLog);
    } catch (err) {
      setError('No se pudo guardar el registro. Intente nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md max-w-md mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 text-center">Registrar Compensación</h2>
      {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        
        <div className="relative">
          <label htmlFor="date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fecha</label>
          <CalendarIcon className="absolute left-3 top-9 w-5 h-5 text-gray-400"/>
          <input type="date" id="date" value={date} onChange={e => setDate(e.target.value)} className="pl-10 mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 dark:text-white"/>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="relative">
            <label htmlFor="startTime" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Hora de Inicio</label>
            <ClockIcon className="absolute left-3 top-9 w-5 h-5 text-gray-400"/>
            <input type="time" id="startTime" value={startTime} onChange={e => setStartTime(e.target.value)} className="pl-10 mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 dark:text-white"/>
          </div>
          <div className="relative">
            <label htmlFor="endTime" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Hora de Fin</label>
            <ClockIcon className="absolute left-3 top-9 w-5 h-5 text-gray-400"/>
            <input type="time" id="endTime" value={endTime} onChange={e => setEndTime(e.target.value)} className="pl-10 mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 dark:text-white"/>
          </div>
        </div>

        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nota</label>
          <textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 dark:text-white" placeholder="Motivo de la compensación..."></textarea>
        </div>

        <div className="pt-4 flex gap-4">
          <button type="button" onClick={onCancel} className="w-full flex justify-center py-2 px-4 border border-gray-300 dark:border-gray-500 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
            Cancelar
          </button>
          <button type="submit" disabled={isSubmitting} className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400">
            {isSubmitting ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default LogCompensationForm;