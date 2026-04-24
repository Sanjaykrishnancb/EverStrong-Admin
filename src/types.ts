export type MembershipStatus = 'active' | 'inactive' | 'pending' | 'expired';

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  membershipType: 
    | 'Gym - Quarterly' 
    | 'Gym - Half Yearly' 
    | 'Gym - Annual' 
    | 'Couples - Quarterly' 
    | 'Couples - Half Yearly' 
    | 'Couples - Annual' 
    | 'Group Class - Monthly';
  status: MembershipStatus;
  joinDate: string;
  expiryDate: string;
  lastVisit?: string;
}

export interface GymClass {
  id: string;
  name: string;
  instructor: string;
  startTime: string;
  endTime: string;
  dayOfWeek: string;
  capacity: number;
  enrolled: number;
  category: 'Yoga' | 'HIIT' | 'Strength' | 'Cardio' | 'Pilates';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Equipment' | 'Supplements' | 'Apparel' | 'Beverages';
  stock: number;
  minStock: number;
  price: number;
  cost: number;
}

export interface Transaction {
  id: string;
  memberId?: string;
  memberName?: string;
  amount: number;
  type: 'Revenue' | 'Expense';
  category: 'Membership' | 'Personal Training' | 'Inventory' | 'Maintenance' | 'EB' | 'Rent' | 'Trainer Salary' | 'New Equipment' | 'Toiletries' | 'Perfume' | 'WiFi' | 'Others';
  date: string;
  description: string;
}
