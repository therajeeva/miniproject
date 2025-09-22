export const generateTouristId = (): string => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  const prefix = 'TID';
  return `${prefix}-${timestamp}-${randomStr}`.toUpperCase();
};

export const formatTouristId = (id: string): string => {
  // Format as TID-XXXXX-XXXXX for better readability
  return id.replace(/(.{3})(.{5})(.{6})/, '$1-$2-$3');
};

export const storeTouristId = (userId: string, touristId: string): void => {
  localStorage.setItem(`touristId_${userId}`, touristId);
  localStorage.setItem('currentTouristId', touristId);
};

export const getTouristId = (userId?: string): string | null => {
  if (userId) {
    return localStorage.getItem(`touristId_${userId}`);
  }
  return localStorage.getItem('currentTouristId');
};