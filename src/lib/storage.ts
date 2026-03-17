export const generateId = () => Math.random().toString(36).substring(2, 15);

export const getCollection = (name: string) => {
  try {
    const data = localStorage.getItem(name);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Error reading from localStorage', e);
    return [];
  }
};

export const setCollection = (name: string, data: any[]) => {
  try {
    localStorage.setItem(name, JSON.stringify(data));
  } catch (e) {
    console.error('Error writing to localStorage', e);
  }
};
