import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { api } from '../api/axios';
import { toast } from 'react-toastify';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [refetchTrigger, setRefetchTrigger] = useState(0);
  const [latestUpdatedTask, setLatestUpdatedTask] = useState(null);

  const fetchNotifications = useCallback(async () => {
    if (user) {
      try {
        const response = await api.get('/notifications/');
        setNotifications(response.data);
        setUnreadCount(response.data.filter(n => !n.is_read).length);
      } catch (error) {
        console.error("Failed to fetch notifications.");
      }
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const triggerRefetch = () => {
    setRefetchTrigger(c => c + 1);
  };

  const addNotification = (newNotification) => {
    setNotifications(prev => [newNotification, ...prev]);
    setUnreadCount(prev => prev + 1);
  };

  const markAsRead = async () => {
    if (unreadCount > 0) {
      try {
        await api.post('/notifications/mark-as-read');
        setUnreadCount(0);
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      } catch (error) {
        console.error("Failed to mark notifications as read.");
      }
    }
  };

  const clearAllNotifications = async () => {
    if (notifications.length === 0) return;
    try {
      await api.delete('/notifications/');
      setNotifications([]);
      setUnreadCount(0);
      toast.success("All notifications cleared.");
    } catch (error) {
      toast.error("Failed to clear notifications.");
      console.error("Failed to clear notifications:", error);
    }
  };

  // --- WebSocket logic is now here ---
  useEffect(() => {
    if (user) {
      const ws = new WebSocket(`ws://127.0.0.1:8000/ws/${user._id}`);
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        if (data.type === "NEW_NOTIFICATION") {
          addNotification(data.payload);
          toast.info(data.payload.message);
        } else if (data.type === "NEW_COMMENT") {
          toast.info("A new comment was posted on a task.");
          triggerRefetch();
        } else if (data.type === "TASK_UPDATED") {
          setLatestUpdatedTask(data.payload);
        }
      };
      ws.onclose = () => console.log("WebSocket disconnected");
      ws.onerror = (error) => console.error("WebSocket error:", error);

      return () => {
        ws.close();
      };
    }
  }, [user]);

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, addNotification, markAsRead, refetchTrigger, latestUpdatedTask, clearAllNotifications }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  return useContext(NotificationContext);
};

