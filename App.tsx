import React, { useState } from 'react';
import { User, Role, ActivityLog } from './types';
import LoginScreen from './components/LoginScreen';
import RegisterScreen from './components/RegisterScreen';
import EmployeeHistoryScreen from './components/EmployeeDashboard';
import AdminDashboard, { ValidationList, ValidationScreen } from './components/AdminDashboard';
import ReportsScreen from './components/ReportsScreen';
import Header from './components/common/Header';
import EmployeeMenu from './components/EmployeeMenu';
import LogOvertimeForm from './components/LogOvertimeForm';
import LogCompensationForm from './components/LogCompensationForm';
import { api } from './services/api';

type View = 
  | 'login' 
  | 'register' 
  | 'employee_menu'
  | 'employee_log_overtime_form'
  | 'employee_log_compensation_form'
  | 'employee_history'
  | 'admin_dashboard' 
  | 'admin_validation_list'
  | 'admin_validation_detail'
  | 'admin_reports';

interface AppState {
  currentUser: User | null;
  currentView: View;
  selectedUserForValidation?: User;
  selectedUserLogs?: ActivityLog[];
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    currentUser: null,
    currentView: 'login',
  });

  const handleLogin = (user: User) => {
    setState({
      currentUser: user,
      currentView: user.role === Role.ADMIN ? 'admin_dashboard' : 'employee_menu',
    });
  };

  const handleLogout = async () => {
    await api.logout();
    setState({
      currentUser: null,
      currentView: 'login',
      selectedUserForValidation: undefined,
      selectedUserLogs: undefined,
    });
  };

  const handleNavigateToRegister = () => {
    setState(s => ({ ...s, currentView: 'register' }));
  };
  
  const handleBackToLogin = () => {
    setState(s => ({ ...s, currentView: 'login' }));
  };

  const handleSelectUserForValidation = (user: User, logs: ActivityLog[]) => {
    setState(s => ({ 
        ...s, 
        currentView: 'admin_validation_detail',
        selectedUserForValidation: user,
        selectedUserLogs: logs
    }));
  };

  const navigateTo = (view: View) => {
    setState(s => ({ ...s, currentView: view }));
  }

  const handleBackToAdminDashboard = () => {
    setState(s => ({
        ...s,
        currentView: 'admin_dashboard',
        selectedUserForValidation: undefined,
        selectedUserLogs: undefined,
    }))
  }
  
  const handleBackToValidationList = () => {
    setState(s => ({
        ...s,
        currentView: 'admin_validation_list',
        selectedUserForValidation: undefined,
        selectedUserLogs: undefined,
    }))
  }

  const renderContent = () => {
    const { currentView, currentUser, selectedUserForValidation, selectedUserLogs } = state;

    switch (currentView) {
      case 'login':
        return <LoginScreen onLogin={handleLogin} onNavigateToRegister={handleNavigateToRegister} />;
      case 'register':
        return <RegisterScreen onRegister={handleLogin} onBackToLogin={handleBackToLogin} />;
      
      // Employee Views
      case 'employee_menu':
        return <EmployeeMenu 
                  user={currentUser!}
                  onNavigateToLogOvertime={() => navigateTo('employee_log_overtime_form')}
                  onNavigateToLogCompensation={() => navigateTo('employee_log_compensation_form')}
                  onNavigateToHistory={() => navigateTo('employee_history')}
                />;
      case 'employee_log_overtime_form':
        return <LogOvertimeForm user={currentUser!} onLogAdded={() => navigateTo('employee_menu')} onCancel={() => navigateTo('employee_menu')} />;
      case 'employee_log_compensation_form':
        return <LogCompensationForm user={currentUser!} onLogAdded={() => navigateTo('employee_menu')} onCancel={() => navigateTo('employee_menu')} />;
      case 'employee_history':
        return <EmployeeHistoryScreen user={currentUser!} onBack={() => navigateTo('employee_menu')} />;

      // Admin Views
      case 'admin_dashboard':
        return <AdminDashboard 
                    onNavigateToValidation={() => navigateTo('admin_validation_list')}
                    onNavigateToReports={() => navigateTo('admin_reports')}
                />;
      case 'admin_validation_list':
        return <ValidationList onSelectUser={handleSelectUserForValidation} onBack={handleBackToAdminDashboard} />;
      case 'admin_validation_detail':
        return <ValidationScreen user={selectedUserForValidation!} initialLogs={selectedUserLogs!} onBack={handleBackToValidationList}/>;
      case 'admin_reports':
        return <ReportsScreen onBack={handleBackToAdminDashboard} />
      default:
        return <LoginScreen onLogin={handleLogin} onNavigateToRegister={handleNavigateToRegister} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 font-sans">
      {state.currentUser && <Header currentUser={state.currentUser} onLogout={handleLogout} />}
      <main className={state.currentUser ? 'pt-20' : ''}>
        {renderContent()}
      </main>
    </div>
  );
};

export default App;