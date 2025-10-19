import React from 'react';
import { User } from '../types';
import { ClockIcon, ReplyIcon, DocumentReportIcon, ChevronRightIcon } from './icons';

interface EmployeeMenuProps {
  user: User;
  onNavigateToLogOvertime: () => void;
  onNavigateToLogCompensation: () => void;
  onNavigateToHistory: () => void;
}

const EmployeeMenu: React.FC<EmployeeMenuProps> = ({ 
    user, 
    onNavigateToLogOvertime, 
    onNavigateToLogCompensation, 
    onNavigateToHistory 
}) => {
  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">Bienvenido,</h2>
      <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">{user.name}</p>
      
      <div className="space-y-4">
        <MenuItem
          icon={<ClockIcon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />}
          bgColor="bg-indigo-100 dark:bg-indigo-900"
          title="Registrar Hora Extra"
          description="Añade un nuevo registro de horas trabajadas."
          onClick={onNavigateToLogOvertime}
        />
        <MenuItem
          icon={<ReplyIcon className="w-6 h-6 text-green-600 dark:text-green-400" />}
          bgColor="bg-green-100 dark:bg-green-900"
          title="Registrar Compensación"
          description="Registra horas que has compensado."
          onClick={onNavigateToLogCompensation}
        />
        <MenuItem
          icon={<DocumentReportIcon className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />}
          bgColor="bg-yellow-100 dark:bg-yellow-900"
          title="Mi Historial y Reportes"
          description="Consulta y filtra todos tus registros."
          onClick={onNavigateToHistory}
        />
      </div>
    </div>
  );
};

interface MenuItemProps {
    icon: React.ReactNode;
    bgColor: string;
    title: string;
    description: string;
    onClick: () => void;
}

const MenuItem: React.FC<MenuItemProps> = ({ icon, bgColor, title, description, onClick }) => (
    <button
        onClick={onClick}
        className="w-full bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow flex justify-between items-center text-left"
    >
        <div className="flex items-center">
            <div className={`p-3 ${bgColor} rounded-lg`}>
                {icon}
            </div>
            <div className="ml-4">
                <h3 className="font-bold text-lg text-gray-800 dark:text-white">{title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
            </div>
        </div>
        <ChevronRightIcon className="w-6 h-6 text-gray-400" />
    </button>
);


export default EmployeeMenu;
