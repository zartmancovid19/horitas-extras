import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../services/api';
import { User, LogStatus, ActivityLog, ActivityType, OvertimeLog, CompensationLog } from '../types';
import { ClockIcon, CalendarIcon, CameraIcon, LocationIcon, ReplyIcon } from './icons';

interface EmployeeHistoryScreenProps {
  user: User;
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

const getStatusClass = (status: LogStatus) => {
  switch (status) {
    case LogStatus.APPROVED:
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
    case LogStatus.REJECTED:
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
    case LogStatus.PENDING:
    default:
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
  }
};

const OvertimeLogItem: React.FC<{ log: OvertimeLog }> = ({ log }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const openMap = (lat: number, lon: number) => window.open(`https://www.google.com/maps?q=${lat},${lon}`, '_blank');

    return <>
        <div className="flex justify-between items-start">
            <div>
                <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 text-sm">
                    <CalendarIcon className="w-4 h-4"/>
                    <span>{new Date(log.date + 'T00:00:00').toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200 font-semibold mt-1">
                    <ClockIcon className="w-4 h-4" />
                    <span>{log.startTime} - {log.endTime}</span>
                </div>
                <p className="text-gray-700 dark:text-gray-300 mt-2 text-sm">{log.notes}</p>
            </div>
            <div className="text-right flex flex-col items-end gap-2">
                 <span className="px-3 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300">
                    Hora Extra
                </span>
                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusClass(log.status)}`}>
                    {log.status}
                </span>
            </div>
        </div>
        <div className="flex items-center justify-end gap-4 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            {log.photoURL && (
                <button onClick={() => setIsModalOpen(true)} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200">
                    <CameraIcon className="w-5 h-5"/>
                </button>
            )}
            {log.location && (
                <button onClick={() => openMap(log.location!.latitude, log.location!.longitude)} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200">
                    <LocationIcon className="w-5 h-5"/>
                </button>
            )}
        </div>
        {isModalOpen && log.photoURL && (
            <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={() => setIsModalOpen(false)}>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg max-w-lg w-full" onClick={e => e.stopPropagation()}>
                    <img src={log.photoURL} alt="Evidencia" className="max-h-[80vh] w-auto mx-auto rounded"/>
                    <button onClick={() => setIsModalOpen(false)} className="mt-4 w-full bg-indigo-600 text-white py-2 rounded">Cerrar</button>
                </div>
            </div>
        )}
    </>;
}

const CompensationLogItem: React.FC<{ log: CompensationLog }> = ({ log }) => {
    return <>
        <div className="flex justify-between items-start">
            <div>
                 <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 text-sm">
                    <CalendarIcon className="w-4 h-4"/>
                    <span>{new Date(log.date + 'T00:00:00').toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-800 dark:text-gray-200 font-semibold mt-1">
                    <ReplyIcon className="w-4 h-4" />
                    <span>{log.startTime} - {log.endTime}</span>
                </div>
                <p className="text-gray-700 dark:text-gray-300 mt-2 text-sm">{log.notes}</p>
            </div>
            <div className="text-right flex flex-col items-end gap-2">
                <span className={`px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300`}>
                    Compensación
                </span>
                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusClass(log.status)}`}>
                    {log.status}
                </span>
            </div>
        </div>
    </>;
}


const EmployeeHistoryScreen: React.FC<EmployeeHistoryScreenProps> = ({ user, onBack }) => {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const fetchActivities = useCallback(async () => {
    setIsLoading(true);
    const userActivities = await api.getActivityForUser(user.id);
    setActivities(userActivities);
    setIsLoading(false);
  }, [user.id]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const balanceData = useMemo(() => {
    let totalOvertime = 0;
    let totalCompensation = 0;

    activities.forEach(activity => {
        if (activity.status === LogStatus.APPROVED) {
            const duration = calculateDuration(activity.startTime, activity.endTime);
            if (activity.type === ActivityType.OVERTIME) {
                totalOvertime += duration;
            } else {
                totalCompensation += duration;
            }
        }
    });

    const balance = totalOvertime - totalCompensation;
    return { totalOvertime, totalCompensation, balance };
  }, [activities]);
  
  const filteredActivities = useMemo(() => {
    return activities.filter(activity => {
      const activityDate = new Date(activity.date);
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      if (filterType !== 'all' && activity.type !== filterType) return false;
      if (start && activityDate < start) return false;
      if (end && activityDate > end) return false;
      
      return true;
    });
  }, [activities, filterType, startDate, endDate]);

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <button onClick={onBack} className="mb-4 text-indigo-600 dark:text-indigo-400 hover:underline">&larr; Volver al menú</button>
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Mi Historial y Reportes</h2>
      
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md mb-6">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Balance de Horas</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">H. Extra Aprobadas</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{balanceData.totalOvertime.toFixed(2)}</p>
            </div>
            <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">H. Compensadas</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{balanceData.totalCompensation.toFixed(2)}</p>
            </div>
            <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Balance Disponible</p>
                <p className={`text-2xl font-bold ${balanceData.balance >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-orange-500'}`}>
                    {balanceData.balance.toFixed(2)}
                </p>
            </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md mb-6">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Filtros de Búsqueda</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select onChange={e => setFilterType(e.target.value)} value={filterType} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md">
                <option value="all">Todos los registros</option>
                <option value={ActivityType.OVERTIME}>Horas Extras</option>
                <option value={ActivityType.COMPENSATION}>Compensaciones</option>
            </select>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder="Fecha de inicio" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 dark:text-white"/>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} placeholder="Fecha de fin" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-gray-900 dark:text-white"/>
        </div>
      </div>

      {isLoading ? (
        <p className="text-center text-gray-500 dark:text-gray-400">Cargando registros...</p>
      ) : filteredActivities.length === 0 ? (
        <div className="text-center py-10">
          <p className="text-gray-500 dark:text-gray-400">No se encontraron registros con los filtros aplicados.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredActivities.map(activity => (
            <li key={`${activity.type}-${activity.id}`} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md hover:shadow-lg transition-shadow">
                {activity.type === ActivityType.OVERTIME ? <OvertimeLogItem log={activity} /> : <CompensationLogItem log={activity} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default EmployeeHistoryScreen;