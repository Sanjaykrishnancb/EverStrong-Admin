import { Member, GymClass, InventoryItem, Transaction } from './types';

export const MOCK_MEMBERS: Member[] = [
  { id: '1', name: 'Alex Johnson', email: 'alex@example.com', phone: '555-0101', membershipType: 'Gym - Quarterly', status: 'active', joinDate: '2023-10-15', expiryDate: '2024-10-15', lastVisit: '2024-03-20' },
  { id: '2', name: 'Sarah Miller', email: 'sarah@example.com', phone: '555-0102', membershipType: 'Group Class - Monthly', status: 'active', joinDate: '2024-01-10', expiryDate: '2024-07-10', lastVisit: '2024-03-21' },
  { id: '3', name: 'Michael Chen', email: 'michael@example.com', phone: '555-0103', membershipType: 'Gym - Annual', status: 'inactive', joinDate: '2023-05-20', expiryDate: '2024-05-20', lastVisit: '2024-02-15' },
  { id: '4', name: 'Emma Wilson', email: 'emma@example.com', phone: '555-0104', membershipType: 'Couples - Quarterly', status: 'active', joinDate: '2024-02-01', expiryDate: '2025-02-01', lastVisit: '2024-03-22' },
];

export const MOCK_CLASSES: GymClass[] = [
  { id: '1', name: 'Morning Yoga', instructor: 'Elena Rodriguez', startTime: '07:00', endTime: '08:00', dayOfWeek: 'Monday', capacity: 20, enrolled: 15, category: 'Yoga' },
  { id: '2', name: 'Power HIIT', instructor: 'Marcus Thorne', startTime: '17:30', endTime: '18:30', dayOfWeek: 'Tuesday', capacity: 15, enrolled: 15, category: 'HIIT' },
  { id: '3', name: 'Strength Lab', instructor: 'Sarah Miller', startTime: '18:00', endTime: '19:30', dayOfWeek: 'Wednesday', capacity: 12, enrolled: 8, category: 'Strength' },
];

export const MOCK_INVENTORY: InventoryItem[] = [
  { id: '1', name: 'Whey Protein (2kg)', category: 'Supplements', stock: 25, minStock: 10, price: 59.99, cost: 35.00 },
  { id: '2', name: 'Yoga Mat', category: 'Equipment', stock: 15, minStock: 5, price: 29.99, cost: 12.00 },
  { id: '3', name: 'Energy Drink', category: 'Beverages', stock: 120, minStock: 50, price: 3.50, cost: 1.20 },
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: '1', amount: 1200.00, type: 'Revenue', category: 'Membership', date: '2024-03-01', description: 'Monthly Memberships' },
  { id: '2', amount: 450.00, type: 'Expense', category: 'EB', date: '2024-03-05', description: 'Electricity Bill' },
  { id: '3', amount: 800.00, type: 'Revenue', category: 'Personal Training', date: '2024-03-10', description: 'PT Sessions' },
  { id: '4', amount: 2000.00, type: 'Expense', category: 'Rent', date: '2024-03-01', description: 'Monthly Rent' },
];
