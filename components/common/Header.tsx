
import React from 'react';
import { User } from '../../types';
import { LogoutIcon } from '../icons';

interface HeaderProps {
  currentUser: User;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentUser, onLogout }) => {
  return (
    <header className="bg-white dark:bg-gray-800 shadow-md p-4 flex justify-between items-center fixed top-0 left-0 right-0 z-50">
      <h1 className="text-xl font-bold text-gray-800 dark:text-white">Control de Horas Extras</h1>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
            {currentUser.picture ? (
                <img src={currentUser.picture} alt={currentUser.name} className="w-8 h-8 rounded-full" />
            ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-sm">
                {currentUser.name.charAt(0).toUpperCase()}
                </div>
            )}
            <span className="text-gray-800 dark:text-white font-medium hidden sm:block">{currentUser.name}</span>
        </div>
        <button
            onClick={onLogout}
            className="text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400 transition-colors"
            aria-label="Cerrar sesión"
        >
            <LogoutIcon className="w-6 h-6" />
        </button>
      </div>
    </header>
  );
};

export default Header;