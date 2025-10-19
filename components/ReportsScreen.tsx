import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { ActivityLog, ActivityType, User, LogStatus } from '../types';
import { DownloadIcon } from './icons';

interface ReportsScreenProps {
  onBack: () => void;
}

const calculateDuration = (startTime: string, endTime: string): number => {
    if (!startTime || !endTime) return 0;
    const start = new Date(`1970-01-01T${startTime}:00`);
    const end = new Date(`1970-01-01T${endTime}:00`);
    let diff = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (diff < 0) diff += 24; // Account for overnight shifts
    return diff;
};

const ReportsScreen: React.FC<ReportsScreenProps> = ({ onBack }) => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filter state
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [activityTypeFilter, setActivityTypeFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [allActivities, allUsers] = await Promise.all([
          api.getAllActivities(),
          api.getEmployees(),
        ]);
        setLogs(allActivities);
        setUsers(allUsers);
      } catch (error) {
        console.error("Failed to fetch report data", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const employeeBalances = useMemo(() => {
    const balances: { [userId: string]: { name: string; overtime: number; compensation: number; balance: number } } = {};

    users.forEach(user => {
      balances[user.id] = { name: user.name, overtime: 0, compensation: 0, balance: 0 };
    });

    logs.forEach(log => {
      if (log.status !== LogStatus.APPROVED) return;
      
      const duration = calculateDuration(log.startTime, log.endTime);
      
      if (balances[log.userId]) {
        if (log.type === ActivityType.OVERTIME) {
          balances[log.userId].overtime += duration;
        } else if (log.type === ActivityType.COMPENSATION) {
          balances[log.userId].compensation += duration;
        }
      }
    });

    Object.values(balances).forEach(b => {
      b.balance = b.overtime - b.compensation;
    });

    return Object.values(balances).sort((a,b) => a.name.localeCompare(b.name));
  }, [logs, users]);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const logDate = new Date(log.date);
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      if (selectedUserId !== 'all' && log.userId !== selectedUserId) return false;
      if (activityTypeFilter !== 'all' && log.type !== activityTypeFilter) return false;
      if (start && logDate < start) return false;
      if (end && logDate > end) return false;
      
      return true;
    });
  }, [logs, selectedUserId, activityTypeFilter, startDate, endDate]);

  const downloadCSV = () => {
    const headers = ['Empleado', 'Tipo', 'Fecha', 'Hora Inicio', 'Hora Fin', 'Notas', 'Estado'];
    const rows = filteredLogs.map(log => [
        log.userName,
        log.type === ActivityType.OVERTIME ? 'Hora Extra' : 'Compensación',
        log.date,
        log.startTime,
        log.endTime,
        `"${log.notes.replace(/"/g, '""')}"`, // Handle quotes in notes
        log.status
    ]);

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'reporte_horas.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <button onClick={onBack} className="mb-4 text-indigo-600 dark:text-indigo-400 hover:underline">&larr; Volver al panel</button>
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Generar Reporte de Horas</h2>

      <div className="mb-8">
        <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Balance de Horas por Empleado</h3>
        <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-lg shadow">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Empleado</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">H. Extra Aprobadas</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">H. Compensadas Aprobadas</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Balance (Horas)</th>
                    </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {employeeBalances.map(emp => (
                        <tr key={emp.name}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{emp.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{emp.overtime.toFixed(2)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{emp.compensation.toFixed(2)}</td>
                            <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${emp.balance >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{emp.balance.toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md mb-6">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Filtros de Reporte Detallado</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="employee-filter" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Empleado</label>
            <select id="employee-filter" value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md">
              <option value="all">Todos los empleados</option>
              {users.map(user => (<option key={user.id} value={user.id}>{user.name}</option>))}
            </select>
          </div>
          <div>
            <label htmlFor="activity-type-filter" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Tipo de Registro</label>
            <select id="activity-type-filter" value={activityTypeFilter} onChange={e => setActivityTypeFilter(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md">
              <option value="all">Todos los Tipos</option>
              <option value={ActivityType.OVERTIME}>Horas Extras</option>
              <option value={ActivityType.COMPENSATION}>Compensaciones</option>
            </select>
          </div>
          <div>
            <label htmlFor="start-date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fecha de Inicio</label>
            <input type="date" id="start-date" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 dark:text-white"/>
          </div>
          <div>
            <label htmlFor="end-date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fecha de Fin</label>
            <input type="date" id="end-date" value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 dark:text-white"/>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-semibold text-gray-800 dark:text-white">Resultados ({filteredLogs.length})</h3>
        <button onClick={downloadCSV} disabled={filteredLogs.length === 0} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:bg-indigo-400 disabled:cursor-not-allowed">
          <DownloadIcon className="w-5 h-5" />
          Descargar CSV
        </button>
      </div>

      <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-lg shadow">
        {isLoading ? (
            <p className="text-center p-8 text-gray-500 dark:text-gray-400">Cargando datos...</p>
        ) : filteredLogs.length === 0 ? (
             <p className="text-center p-8 text-gray-500 dark:text-gray-400">No se encontraron registros con los filtros aplicados.</p>
        ) : (
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Empleado</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Tipo</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Fecha</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Horario</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Estado</th>
                    </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {filteredLogs.map(log => (
                        <tr key={`${log.type}-${log.id}`}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{log.userName}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{log.type === ActivityType.OVERTIME ? 'Hora Extra' : 'Compensación'}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{log.date}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{log.startTime} - {log.endTime}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${log.status === LogStatus.APPROVED ? 'bg-green-100 text-green-800' : log.status === LogStatus.REJECTED ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                    {log.status}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        )}
      </div>
    </div>
  );
};

export default ReportsScreen;