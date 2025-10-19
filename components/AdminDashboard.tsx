import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { User, OvertimeLog, LogStatus, ActivityLog, ActivityType } from '../types';
import { ClockIcon, CalendarIcon, CameraIcon, LocationIcon, ClipboardListIcon, ChevronRightIcon, DownloadIcon } from './icons';

interface AdminDashboardProps {
  onNavigateToValidation: () => void;
  onNavigateToReports: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigateToValidation, onNavigateToReports }) => {
    return (
        <div className="p-4 max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 text-center">Panel de Administrador</h2>
            <div className="space-y-4">
                <button
                    onClick={onNavigateToValidation}
                    className="w-full bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow flex justify-between items-center text-left"
                >
                    <div className="flex items-center">
                        <div className="p-3 bg-indigo-100 dark:bg-indigo-900 rounded-lg">
                            <ClockIcon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div className="ml-4">
                            <h3 className="font-bold text-lg text-gray-800 dark:text-white">Validar Registros</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Aprobar o rechazar horas extras y compensaciones.</p>
                        </div>
                    </div>
                    <ChevronRightIcon className="w-6 h-6 text-gray-400" />
                </button>

                <button
                    onClick={onNavigateToReports}
                    className="w-full bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow flex justify-between items-center text-left"
                >
                    <div className="flex items-center">
                        <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                           <ClipboardListIcon className="w-6 h-6 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="ml-4">
                            <h3 className="font-bold text-lg text-gray-800 dark:text-white">Generar Reportes</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Exportar registros y ver balance de horas.</p>
                        </div>
                    </div>
                     <ChevronRightIcon className="w-6 h-6 text-gray-400" />
                </button>
            </div>
        </div>
    );
};

interface ValidationListProps {
  onSelectUser: (user: User, logs: ActivityLog[]) => void;
  onBack: () => void;
}

export const ValidationList: React.FC<ValidationListProps> = ({ onSelectUser, onBack }) => {
  const [usersWithPendingLogs, setUsersWithPendingLogs] = useState<User[]>([]);
  const [allActivities, setAllActivities] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    const activities = await api.getAllActivities();
    setAllActivities(activities);
    
    const pendingActivities = activities.filter(activity => activity.status === LogStatus.PENDING);
    const userIdsWithPending = [...new Set(pendingActivities.map(activity => activity.userId))];

    const allEmployees = await api.getEmployees();
    setUsersWithPendingLogs(allEmployees.filter(user => userIdsWithPending.includes(user.id)));

    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  const handleUserClick = (user: User) => {
    const userActivities = allActivities.filter(activity => activity.userId === user.id);
    onSelectUser(user, userActivities);
  };

  return (
    <div className="p-4">
      <button onClick={onBack} className="mb-4 text-indigo-600 dark:text-indigo-400 hover:underline">&larr; Volver al panel</button>
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Validación de Registros</h2>
      {isLoading ? (
        <p className="text-center text-gray-500 dark:text-gray-400">Cargando solicitudes...</p>
      ) : usersWithPendingLogs.length === 0 ? (
        <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-lg shadow">
          <p className="text-gray-500 dark:text-gray-400">No hay solicitudes pendientes por validar.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {usersWithPendingLogs.map(user => {
            const pendingCount = allActivities.filter(log => log.userId === user.id && log.status === LogStatus.PENDING).length;
            return (
              <div key={user.id} onClick={() => handleUserClick(user)} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-lg text-gray-800 dark:text-white">{user.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{pendingCount}</span>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Pendiente(s)</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};


interface ValidationScreenProps {
  user: User;
  initialLogs: ActivityLog[];
  onBack: () => void;
}

export const ValidationScreen: React.FC<ValidationScreenProps> = ({ user, initialLogs, onBack }) => {
    const [logs, setLogs] = useState<ActivityLog[]>(initialLogs);
    const [viewingPhoto, setViewingPhoto] = useState<string | null>(null);
    
    const handleStatusUpdate = async (activity: ActivityLog, status: LogStatus) => {
        try {
            let updatedLog: ActivityLog;
            if (activity.type === ActivityType.OVERTIME) {
                const updatedOvertime = await api.updateLogStatus(activity.id, status);
                updatedLog = { ...updatedOvertime, type: ActivityType.OVERTIME };
            } else {
                const updatedCompensation = await api.updateCompensationStatus(activity.id, status);
                updatedLog = { ...updatedCompensation, type: ActivityType.COMPENSATION };
            }
            setLogs(logs.map(log => log.id === activity.id && log.type === activity.type ? updatedLog : log));
        } catch (error) {
            console.error("Failed to update status", error);
        }
    };

    const openMap = (lat: number, lon: number) => {
        window.open(`https://www.google.com/maps?q=${lat},${lon}`, '_blank');
    };

    return (
        <div className="p-4">
            <button onClick={onBack} className="mb-4 text-indigo-600 dark:text-indigo-400 hover:underline">&larr; Volver a la lista</button>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Registros de {user.name}</h2>
            <ul className="space-y-4">
                {logs.map(log => {
                    const isOvertime = log.type === ActivityType.OVERTIME;
                    
                    const statusClasses = {
                        [LogStatus.APPROVED]: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
                        [LogStatus.REJECTED]: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
                        [LogStatus.PENDING]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
                    };

                    return (
                        <li key={`${log.type}-${log.id}`} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 text-sm">
                                        <CalendarIcon className="w-4 h-4" /> <span>{new Date(log.date + 'T00:00:00').toLocaleDateString()}</span>
                                        <ClockIcon className="w-4 h-4" /> <span>{log.startTime} - {log.endTime}</span>
                                    </div>
                                    <p className="text-gray-700 dark:text-gray-300 my-2">{log.notes}</p>
                                </div>
                                <span className={`px-2 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${!isOvertime ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' : ''}`}>
                                    {isOvertime ? 'Hora Extra' : 'Compensación'}
                                </span>
                            </div>
                            
                            {isOvertime && (log as OvertimeLog).photoURL && (
                                <div className="flex items-center gap-4 mt-3">
                                    {(log as OvertimeLog).photoURL && (
                                        <button onClick={() => setViewingPhoto((log as OvertimeLog).photoURL!)} className="flex items-center gap-1.5 text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 transition-colors">
                                            <CameraIcon className="w-5 h-5"/> Ver Foto
                                        </button>
                                    )}
                                    {(log as OvertimeLog).location && (
                                        <button onClick={() => openMap((log as OvertimeLog).location!.latitude, (log as OvertimeLog).location!.longitude)} className="flex items-center gap-1.5 text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 transition-colors">
                                            <LocationIcon className="w-5 h-5"/> Ver Ubicación
                                        </button>
                                    )}
                                </div>
                            )}

                            <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                 <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusClasses[log.status]}`}>
                                    {log.status}
                                </span>
                               {log.status === LogStatus.PENDING && (
                                    <div className="flex gap-2">
                                        <button onClick={() => handleStatusUpdate(log, LogStatus.REJECTED)} className="px-3 py-1 text-sm font-medium text-red-700 bg-red-100 rounded-md hover:bg-red-200 dark:bg-red-900 dark:text-red-300 dark:hover:bg-red-800">Rechazar</button>
                                        <button onClick={() => handleStatusUpdate(log, LogStatus.APPROVED)} className="px-3 py-1 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700">Aprobar</button>
                                    </div>
                               )}
                            </div>
                        </li>
                    )
                })}
            </ul>

            {viewingPhoto && (
                <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={() => setViewingPhoto(null)}>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg max-w-lg w-full" onClick={e => e.stopPropagation()}>
                        <img src={viewingPhoto} alt="Evidencia de horas extras" className="max-h-[80vh] w-auto mx-auto rounded"/>
                        <button onClick={() => setViewingPhoto(null)} className="mt-4 w-full bg-indigo-600 text-white py-2 rounded">Cerrar</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;