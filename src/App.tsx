import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  CreditCard, 
  Package, 
  BarChart3, 
  Settings, 
  LogOut, 
  Plus, 
  Search, 
  Download,
  Edit2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  UserPlus,
  Bell,
  LogIn,
  Menu,
  Trash2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { formatCurrency, formatDate, cn } from './lib/utils';
import { MOCK_MEMBERS, MOCK_CLASSES, MOCK_INVENTORY, MOCK_TRANSACTIONS } from './constants';
import { Member, GymClass, InventoryItem, Transaction } from './types';
import * as XLSX from 'xlsx';
import { Toaster, toast } from 'sonner';
import { auth, db, signInWithGoogle, logout } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  doc, 
  query, 
  orderBy,
  getDocFromServer
} from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

interface SidebarContentProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  dbStatus: 'connected' | 'error' | 'connecting';
}

const SidebarContent = ({ activeTab, setActiveTab, dbStatus }: SidebarContentProps) => (
  <>
    <div className="p-8 border-b border-slate-100/50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center shadow-lg shadow-slate-200">
            <BarChart3 className="text-white w-6 h-6" />
          </div>
          <span className="font-display font-bold text-2xl tracking-tight text-slate-900">EverStrong</span>
        </div>
        <div className={cn(
          "w-2 h-2 rounded-full",
          dbStatus === 'connected' ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : 
          dbStatus === 'error' ? "bg-rose-500 animate-pulse" : "bg-amber-500"
        )} />
      </div>
    </div>
    
    <nav className="flex-1 p-6 space-y-2">
      {[
        { id: 'dashboard', icon: BarChart3, label: 'Dashboard' },
        { id: 'members', icon: Users, label: 'Members' },
        { id: 'schedule', icon: Calendar, label: 'Schedule' },
        { id: 'inventory', icon: Package, label: 'Inventory' },
        { id: 'expenses', icon: DollarSign, label: 'Expenses' },
        { id: 'finance', icon: CreditCard, label: 'Finance' },
        { id: 'settings', icon: Settings, label: 'Settings' },
      ].map((item) => (
        <button
          key={item.id}
          onClick={() => setActiveTab(item.id)}
          className={cn(
            "w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-semibold transition-all duration-500",
            activeTab === item.id 
              ? "sidebar-item-active" 
              : "text-slate-500 hover:bg-slate-100/50 hover:text-slate-900"
          )}
        >
          <item.icon className={cn("w-5 h-5 transition-colors duration-500", activeTab === item.id ? "text-white" : "text-slate-400")} />
          {item.label}
        </button>
      ))}
    </nav>
    
    <div className="p-4 border-t border-slate-100">
      <button 
        onClick={logout}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-all duration-200"
      >
        <LogOut className="w-5 h-5" />
        Sign Out
      </button>
    </div>
  </>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [members, setMembers] = useState<Member[]>([]);
  const [classes, setClasses] = useState<GymClass[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState<'connected' | 'error' | 'connecting'>('connecting');

  // Modal States
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isEditMemberModalOpen, setIsEditMemberModalOpen] = useState(false);
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [isEditTransactionModalOpen, setIsEditTransactionModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    category: 'Maintenance' as Transaction['category'],
    date: new Date().toISOString().split('T')[0]
  });
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editTransactionAmount, setEditTransactionAmount] = useState<string>("");
  const [refundAmount, setRefundAmount] = useState<string>("");
  const [isRefund, setIsRefund] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string;
    description: string;
    onConfirm: (refund?: number) => void;
    actionLabel?: string;
    variant?: 'default' | 'destructive';
    showRefundInput?: boolean;
  } | null>(null);

  // Form States
  const [newMember, setNewMember] = useState<Partial<Member>>({
    name: '',
    email: '',
    phone: '',
    membershipType: 'Gym - Quarterly' as any,
    status: 'active'
  });

  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const [newClass, setNewClass] = useState<Partial<GymClass>>({
    name: '',
    instructor: '',
    startTime: '09:00',
    endTime: '10:00',
    dayOfWeek: 'Monday',
    capacity: 20,
    enrolled: 0,
    category: 'Strength'
  });

  const [newItem, setNewItem] = useState<Partial<InventoryItem>>({
    name: '',
    category: 'Equipment',
    stock: 0,
    minStock: 5,
    price: 0,
    cost: 0
  });

  const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null) => {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
      },
      operationType,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    toast.error(`Database error: ${operationType} failed on ${path}`);
  };

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Connection Test
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'system', 'connection'));
        setDbStatus('connected');
      } catch (error) {
        if (error instanceof Error && (error.message.includes('the client is offline') || error.message.includes('permission-denied'))) {
          // Permission denied is actually a good sign for connection if the doc doesn't exist/is protected
          if (error.message.includes('permission-denied')) {
            setDbStatus('connected');
          } else {
            console.error("Firebase connection failed:", error.message);
            setDbStatus('error');
            toast.error("Database connection failure. Check console for details.");
          }
        }
      }
    }
    testConnection();
  }, []);

  // Firestore Listeners
  useEffect(() => {
    if (!user) {
      setMembers([]);
      setClasses([]);
      setInventory([]);
      setTransactions([]);
      return;
    }

    const unsubMembers = onSnapshot(collection(db, 'members'), 
      (snapshot) => {
        setMembers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Member)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'members')
    );

    const unsubClasses = onSnapshot(collection(db, 'classes'), 
      (snapshot) => {
        setClasses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GymClass)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'classes')
    );

    const unsubInventory = onSnapshot(collection(db, 'inventory'), 
      (snapshot) => {
        setInventory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryItem)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'inventory')
    );

    const unsubTransactions = onSnapshot(query(collection(db, 'transactions'), orderBy('date', 'desc')), 
      (snapshot) => {
        setTransactions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction)));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    return () => {
      unsubMembers();
      unsubClasses();
      unsubInventory();
      unsubTransactions();
    };
  }, [user]);

  // Seed data if empty (Admin only)
  const seedData = async () => {
    if (!user || user.email !== 'sanjaykrishnan1994@gmail.com') return;
    
    try {
      if (members.length === 0) {
        for (const m of MOCK_MEMBERS) {
          const { id, ...data } = m;
          await addDoc(collection(db, 'members'), data);
        }
      }
      if (classes.length === 0) {
        for (const c of MOCK_CLASSES) {
          const { id, ...data } = c;
          await addDoc(collection(db, 'classes'), data);
        }
      }
      if (inventory.length === 0) {
        for (const i of MOCK_INVENTORY) {
          const { id, ...data } = i;
          await addDoc(collection(db, 'inventory'), data);
        }
      }
      if (transactions.length === 0) {
        for (const t of MOCK_TRANSACTIONS) {
          const { id, ...data } = t;
          await addDoc(collection(db, 'transactions'), data);
        }
      }
      toast.success("Database seeded with sample data");
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seeding');
    }
  };

  const exportToExcel = (data: any[], fileName: string) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
    toast.success(`Exported ${fileName} successfully`);
  };

  const handleAddMember = async () => {
    if (!newMember.name || !newMember.email) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      const joinDate = new Date().toISOString();
      const expiryDate = new Date();
      
      let amount = 0;
      let monthsToAdd = 1;

      switch (newMember.membershipType as string) {
        case 'Gym - Quarterly':
          amount = 4000;
          monthsToAdd = 3;
          break;
        case 'Gym - Half Yearly':
          amount = 7500;
          monthsToAdd = 6;
          break;
        case 'Gym - Annual':
          amount = 14000;
          monthsToAdd = 12;
          break;
        case 'Couples - Quarterly':
          amount = 7000;
          monthsToAdd = 3;
          break;
        case 'Couples - Half Yearly':
          amount = 13000;
          monthsToAdd = 6;
          break;
        case 'Couples - Annual':
          amount = 25000;
          monthsToAdd = 12;
          break;
        case 'Group Class - Monthly':
          amount = 2000;
          monthsToAdd = 1;
          break;
        default:
          amount = 0;
          monthsToAdd = 1;
      }

      expiryDate.setMonth(expiryDate.getMonth() + monthsToAdd);

      const memberRef = await addDoc(collection(db, 'members'), {
        ...newMember,
        joinDate,
        expiryDate: expiryDate.toISOString(),
        lastVisit: null
      });

      // Save Transaction
      await addDoc(collection(db, 'transactions'), {
        memberId: memberRef.id,
        memberName: newMember.name,
        amount: amount,
        type: 'Revenue',
        category: 'Membership',
        date: joinDate,
        description: `Membership Payment - ${newMember.membershipType}`
      });

      toast.success("Member added and transaction recorded");
      setIsMemberModalOpen(false);
      setNewMember({ name: '', email: '', phone: '', membershipType: 'Gym - Quarterly' as any, status: 'active' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'members');
    }
  };

  const handleUpdateMember = async () => {
    if (!editingMember || !editingMember.name || !editingMember.email) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      const memberRef = doc(db, 'members', editingMember.id);
      await updateDoc(memberRef, {
        name: editingMember.name,
        email: editingMember.email,
        phone: editingMember.phone,
        membershipType: editingMember.membershipType,
        status: editingMember.status,
        expiryDate: editingMember.expiryDate
      });

      toast.success("Member updated successfully");
      setIsEditMemberModalOpen(false);
      setEditingMember(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'members');
    }
  };

  const handleAddExpense = async () => {
    if (!newExpense.description || !newExpense.amount) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      const amount = parseFloat(newExpense.amount);
      if (isNaN(amount)) {
        toast.error("Please enter a valid amount");
        return;
      }

      await addDoc(collection(db, 'transactions'), {
        amount,
        type: 'Expense',
        category: newExpense.category,
        date: newExpense.date,
        description: newExpense.description
      });

      toast.success("Expense recorded successfully");
      setIsExpenseModalOpen(false);
      setNewExpense({
        description: '',
        amount: '',
        category: 'Maintenance',
        date: new Date().toISOString().split('T')[0]
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'transactions');
    }
  };

  const handleDeleteMember = async (id: string, name: string) => {
    confirmAction({
      title: "Delete Member?",
      description: `Permanently delete ${name}? You can also record a refund if returning money.`,
      actionLabel: "Delete Member",
      variant: 'destructive',
      showRefundInput: true,
      onConfirm: async (refund?: number) => {
        try {
          await deleteDoc(doc(db, 'members', id));
          
          if (refund && refund > 0) {
            await addDoc(collection(db, 'transactions'), {
              memberId: id,
              memberName: name,
              amount: refund,
              type: 'Expense',
              category: 'Refund',
              date: new Date().toISOString(),
              description: `Refund for deleted member: ${name}`
            });
            toast.success(`Member deleted and ₹${refund} refund recorded`);
          } else {
            toast.success("Member deleted successfully");
          }
          
          setIsEditMemberModalOpen(false);
          setEditingMember(null);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, 'members');
        }
      }
    });
  };

  const handleDeleteClass = async (id: string) => {
    confirmAction({
      title: "Delete Class?",
      description: "Are you sure you want to remove this class from the schedule?",
      actionLabel: "Delete Class",
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'classes', id));
          toast.success("Class deleted successfully");
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, 'classes');
        }
      }
    });
  };

  const handleDeleteItem = async (id: string) => {
    confirmAction({
      title: "Delete Item?",
      description: "This will remove the item from your inventory tracking.",
      actionLabel: "Delete Item",
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'inventory', id));
          toast.success("Item deleted successfully");
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, 'inventory');
        }
      }
    });
  };

  const handleEditTransaction = async () => {
    if (!editingTransaction || !editTransactionAmount) return;
    
    try {
      const amount = parseFloat(editTransactionAmount);
      if (isNaN(amount)) {
        toast.error("Please enter a valid amount");
        return;
      }

      await updateDoc(doc(db, 'transactions', editingTransaction.id), {
        amount: amount
      });
      
      toast.success("Transaction updated successfully");
      setIsEditTransactionModalOpen(false);
      setEditingTransaction(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'transactions');
    }
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx);
    setEditTransactionAmount(tx.amount.toString());
    setIsEditTransactionModalOpen(true);
  };

  const confirmAction = (config: {
    title: string;
    description: string;
    onConfirm: (refund?: number) => void;
    actionLabel?: string;
    variant?: 'default' | 'destructive';
    showRefundInput?: boolean;
  }) => {
    setRefundAmount("");
    setIsRefund(false);
    setConfirmConfig(config);
    setIsConfirmDialogOpen(true);
  };

  const handleAddClass = async () => {
    if (!newClass.name || !newClass.instructor) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      await addDoc(collection(db, 'classes'), newClass);
      toast.success("Class added successfully");
      setIsClassModalOpen(false);
      setNewClass({
        name: '',
        instructor: '',
        startTime: '09:00',
        endTime: '10:00',
        dayOfWeek: 'Monday',
        capacity: 20,
        enrolled: 0,
        category: 'Strength'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'classes');
    }
  };

  const handleAddItem = async () => {
    if (!newItem.name || newItem.price === undefined) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      await addDoc(collection(db, 'inventory'), newItem);
      toast.success("Item added successfully");
      setIsInventoryModalOpen(false);
      setNewItem({
        name: '',
        category: 'Equipment',
        stock: 0,
        minStock: 5,
        price: 0,
        cost: 0
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'inventory');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFCFB]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FDFCFB] flex items-center justify-center p-6 font-sans overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-[10%] -left-[10%] w-[60%] h-[60%] bg-indigo-100/30 rounded-full blur-[120px] animate-pulse"></div>
          <div className="absolute -bottom-[10%] -right-[10%] w-[60%] h-[60%] bg-slate-200/30 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>
        
        <Card className="w-full max-w-[480px] border-none shadow-[0_32px_64px_-12px_rgba(0,0,0,0.06)] rounded-[3rem] overflow-hidden bg-white/70 backdrop-blur-2xl relative z-10 animate-in fade-in slide-up duration-1000 border border-white/40">
          <CardHeader className="pt-16 pb-8 px-12 text-center">
            <div className="w-24 h-24 bg-slate-900 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-slate-200 mx-auto mb-10 animate-in fade-in slide-up stagger-1 rotate-3">
              <BarChart3 className="text-white w-10 h-10" />
            </div>
            <div className="animate-in fade-in slide-up stagger-2">
              <h1 className="text-5xl font-bold font-display text-slate-900 mb-4 tracking-tight">EverStrong</h1>
              <p className="text-slate-500 font-medium text-lg serif italic">The ultimate gym management experience.</p>
            </div>
          </CardHeader>
          <CardContent className="px-12 pb-16 animate-in fade-in slide-up stagger-3">
            <div className="space-y-10">
              <div className="p-8 bg-slate-50/50 rounded-[2rem] border border-slate-100/50 text-center">
                <p className="text-sm text-slate-500 font-medium leading-relaxed">
                  Access your dashboard to manage members, schedules, and track your gym's growth in real-time.
                </p>
              </div>
              <Button 
                onClick={signInWithGoogle} 
                className="w-full h-16 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl shadow-2xl shadow-slate-200 flex items-center justify-center gap-4 text-lg font-bold transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <LogIn className="w-6 h-6" />
                Sign in with Google
              </Button>
              <div className="flex items-center justify-center gap-2">
                <div className="h-px w-8 bg-slate-200"></div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Secure Enterprise Access
                </p>
                <div className="h-px w-8 bg-slate-200"></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalRevenue = transactions
    .filter(t => t.type === 'Revenue')
    .reduce((acc, t) => acc + t.amount, 0);
  
  const totalExpenses = transactions
    .filter(t => t.type === 'Expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const netProfit = totalRevenue - totalExpenses;

  const filteredMembers = members.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#FDFCFB] flex">
      <Toaster position="top-right" />
      
      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-slate-100/50 flex flex-col hidden lg:flex">
        <SidebarContent activeTab={activeTab} setActiveTab={setActiveTab} dbStatus={dbStatus} />
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-24 bg-white/70 backdrop-blur-xl border-b border-slate-100/50 flex items-center justify-between px-4 sm:px-12 shrink-0 sticky top-0 z-10">
          <div className="flex items-center gap-6 flex-1">
            <Sheet>
              <SheetTrigger 
                render={(props) => (
                  <Button {...props} variant="ghost" size="icon" className="lg:hidden rounded-2xl hover:bg-slate-50">
                    <Menu className="w-6 h-6 text-slate-600" />
                  </Button>
                )}
              />
              <SheetContent side="left" className="p-0 w-72">
                <SidebarContent activeTab={activeTab} setActiveTab={setActiveTab} dbStatus={dbStatus} />
              </SheetContent>
            </Sheet>
            <div className="relative w-full max-w-md hidden sm:block">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input 
                placeholder="Search analytics, members..." 
                className="pl-12 h-12 bg-slate-50/50 border-slate-100/50 rounded-2xl focus-visible:ring-slate-900 focus-visible:bg-white transition-all duration-300"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            <Button variant="ghost" size="icon" className="relative rounded-2xl hover:bg-slate-50 transition-all duration-300">
              <Bell className="w-5 h-5 text-slate-600" />
              <span className="absolute top-3 right-3 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white"></span>
            </Button>
            <div className="h-10 w-px bg-slate-100/80"></div>
            <div className="flex items-center gap-5">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-900 tracking-tight">{user.displayName}</p>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">{user.email === 'sanjaykrishnan1994@gmail.com' ? 'Super Admin' : 'Staff'}</p>
              </div>
              <Avatar className="h-12 w-12 border-2 border-white shadow-xl shadow-slate-200 transition-transform duration-500 hover:scale-110">
                <AvatarImage src={user.photoURL || `https://picsum.photos/seed/${user.uid}/100/100`} />
                <AvatarFallback className="bg-slate-900 text-white font-bold">{user.displayName?.charAt(0)}</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-12 scroll-smooth">
          {activeTab === 'dashboard' && (
            <div className="space-y-12 animate-in fade-in slide-up duration-1000">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-3 tracking-tight">Gym Overview</h1>
                  <p className="text-slate-500 font-medium text-lg serif italic">Welcome back! Here's what's happening today.</p>
                </div>
                <div className="flex flex-wrap gap-4">
                  {user.email === 'sanjaykrishnan1994@gmail.com' && members.length === 0 && (
                    <Button variant="outline" onClick={seedData} className="rounded-2xl border-slate-200 h-12 px-6 font-bold hover:bg-slate-50 transition-all">
                      Seed Data
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => exportToExcel(transactions, 'Financial_Report')} className="rounded-2xl border-slate-200 flex-1 sm:flex-none">
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                  <Button 
                    onClick={() => setIsMemberModalOpen(true)}
                    className="bg-slate-900 hover:bg-slate-800 rounded-2xl shadow-2xl shadow-slate-200 px-8 h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Member
                  </Button>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                <div className="animate-in fade-in slide-up stagger-1">
                  <StatCard 
                    title="Total Members" 
                    value={members.length.toString()} 
                    trend="+12%" 
                    icon={Users} 
                    color="indigo" 
                  />
                </div>
                <div className="animate-in fade-in slide-up stagger-2">
                  <StatCard 
                    title="Monthly Revenue" 
                    value={formatCurrency(totalRevenue)} 
                    trend="+8.2%" 
                    icon={TrendingUp} 
                    color="emerald" 
                  />
                </div>
                <div className="animate-in fade-in slide-up stagger-3">
                  <StatCard 
                    title="Active Classes" 
                    value={classes.length.toString()} 
                    trend="Stable" 
                    icon={Calendar} 
                    color="amber" 
                  />
                </div>
                <div className="animate-in fade-in slide-up stagger-4">
                  <StatCard 
                    title="Net Profit" 
                    value={formatCurrency(netProfit)} 
                    trend="+5.4%" 
                    icon={DollarSign} 
                    color="blue" 
                  />
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 border-none glass-card premium-shadow rounded-[2.5rem] overflow-hidden">
                  <CardHeader className="p-8 pb-0">
                    <CardTitle className="text-xl font-bold tracking-tight">Revenue vs Expenses</CardTitle>
                    <CardDescription className="serif italic">Financial performance over the last 30 days</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[400px] p-8">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={transactions.length > 0 ? [...transactions].reverse() : []}>
                        <defs>
                          <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0f172a" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#0f172a" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 50px rgba(0,0,0,0.1)', background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)' }}
                        />
                        <Area type="monotone" dataKey="amount" stroke="#0f172a" fillOpacity={1} fill="url(#colorRev)" strokeWidth={4} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="border-none glass-card premium-shadow rounded-[2.5rem] overflow-hidden">
                  <CardHeader className="p-8 pb-0">
                    <CardTitle className="text-xl font-bold tracking-tight">Membership Distribution</CardTitle>
                    <CardDescription className="serif italic">By plan type</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[400px] p-8 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[
                        { name: 'Gym', count: members.filter(m => m.membershipType.startsWith('Gym')).length },
                        { name: 'Couples', count: members.filter(m => m.membershipType.startsWith('Couples')).length },
                        { name: 'Group', count: members.filter(m => m.membershipType.startsWith('Group')).length },
                      ]}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip cursor={{fill: 'rgba(241, 245, 249, 0.5)'}} />
                        <Bar dataKey="count" fill="#0f172a" radius={[12, 12, 0, 0]} barSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Recent Members Table */}
              <Card className="border-none glass-card premium-shadow rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold tracking-tight">Recent Members</CardTitle>
                    <CardDescription className="serif italic">Newest additions to the gym family</CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" className="text-slate-900 font-bold hover:bg-slate-50 rounded-xl px-4" onClick={() => setActiveTab('members')}>
                    View All
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent border-slate-100 bg-slate-50/30">
                        <TableHead className="px-8 py-4 font-bold text-slate-400 uppercase tracking-widest text-[10px]">Member</TableHead>
                        <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Plan</TableHead>
                        <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Status</TableHead>
                        <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Joined</TableHead>
                        <TableHead className="text-right px-8 font-bold text-slate-400 uppercase tracking-widest text-[10px]">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.slice(0, 5).map((member) => (
                        <TableRow key={member.id} className="border-slate-50 hover:bg-slate-50/50 transition-all duration-300 group">
                          <TableCell className="px-8 py-5">
                            <div className="flex items-center gap-4">
                              <Avatar className="h-10 w-10 border-2 border-white shadow-sm transition-transform group-hover:scale-110">
                                <AvatarImage src={`https://picsum.photos/seed/${member.id}/100/100`} />
                                <AvatarFallback className="bg-slate-100 text-slate-600 font-bold">{member.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-bold text-slate-900 tracking-tight">{member.name}</p>
                                <p className="text-xs text-slate-400">{member.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border-slate-200 text-slate-500">
                              {member.membershipType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={cn(
                              "font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border-none shadow-sm",
                              member.status === 'active' ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"
                            )}>
                              {member.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-slate-500 text-sm font-medium">
                            {formatDate(member.joinDate)}
                          </TableCell>
                          <TableCell className="text-right px-8">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="rounded-xl font-bold hover:bg-slate-100"
                              onClick={() => {
                                setEditingMember(member);
                                setIsEditMemberModalOpen(true);
                              }}
                            >
                              Edit
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'members' && (
            <div className="space-y-12 animate-in fade-in slide-up duration-1000">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-3 tracking-tight">Member Management</h1>
                  <p className="text-slate-500 font-medium text-lg serif italic">Manage your community and membership plans.</p>
                </div>
                <div className="flex flex-wrap gap-4">
                  <Button variant="outline" onClick={() => exportToExcel(members, 'Gym_Members')} className="rounded-2xl border-slate-200 h-12 px-6 font-bold hover:bg-slate-50 transition-all">
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                  <Button 
                    onClick={() => setIsMemberModalOpen(true)}
                    className="bg-slate-900 hover:bg-slate-800 rounded-2xl shadow-2xl shadow-slate-200 px-8 h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add Member
                  </Button>
                </div>
              </div>
              
              <Card className="border-none glass-card premium-shadow rounded-[2.5rem] overflow-hidden">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/30 border-slate-100 hover:bg-slate-50/30">
                        <TableHead className="px-10 py-6 font-bold text-slate-400 uppercase tracking-widest text-[10px]">Name</TableHead>
                        <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Membership</TableHead>
                        <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Status</TableHead>
                        <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Expiry Date</TableHead>
                        <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Last Visit</TableHead>
                        <TableHead className="text-right px-10 font-bold text-slate-400 uppercase tracking-widest text-[10px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredMembers.map((member) => (
                        <TableRow key={member.id} className="border-slate-50 hover:bg-slate-50/50 transition-all duration-300 group">
                          <TableCell className="px-10 py-6">
                            <div className="flex items-center gap-4">
                              <Avatar className="h-12 w-12 border-2 border-white shadow-sm transition-transform group-hover:scale-110">
                                <AvatarImage src={`https://picsum.photos/seed/${member.id}/100/100`} />
                                <AvatarFallback className="bg-slate-100 text-slate-600 font-bold">{member.name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-bold text-slate-900 tracking-tight">{member.name}</p>
                                <p className="text-xs text-slate-400">{member.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-wider px-4 py-1.5 rounded-full border-slate-200 text-slate-500">
                              {member.membershipType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={cn(
                              "font-bold text-[10px] uppercase tracking-wider px-4 py-1.5 rounded-full border-none shadow-sm",
                              member.status === 'active' ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"
                            )}>
                              {member.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm font-bold text-slate-600">{formatDate(member.expiryDate)}</TableCell>
                          <TableCell className="text-sm font-medium text-slate-400">{member.lastVisit ? formatDate(member.lastVisit) : 'Never'}</TableCell>
                          <TableCell className="text-right px-10">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="rounded-xl hover:bg-slate-100 font-bold text-xs px-4"
                              onClick={() => {
                                setEditingMember(member);
                                setIsEditMemberModalOpen(true);
                              }}
                            >
                              Manage
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'schedule' && (
            <div className="space-y-12 animate-in fade-in slide-up duration-1000">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-3 tracking-tight">Class Schedule</h1>
                  <p className="text-slate-500 font-medium text-lg serif italic">Weekly fitness classes and instructor assignments.</p>
                </div>
                <Button 
                  onClick={() => setIsClassModalOpen(true)}
                  className="bg-slate-900 hover:bg-slate-800 rounded-2xl shadow-2xl shadow-slate-200 px-8 h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Class
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                {classes.map((cls, idx) => (
                  <Card key={cls.id} className={cn(
                    "border-none glass-card premium-shadow hover:shadow-2xl hover:-translate-y-2 transition-all duration-700 rounded-[2.5rem] overflow-hidden animate-in fade-in slide-up",
                    `stagger-${(idx % 4) + 1}`
                  )}>
                    <CardHeader className="p-8 pb-4">
                      <div className="flex justify-between items-start mb-6">
                        <Badge className={cn(
                          "font-bold text-[10px] uppercase tracking-widest px-4 py-1.5 rounded-full border-none shadow-sm",
                          cls.category === 'Yoga' ? "bg-purple-50 text-purple-600" :
                          cls.category === 'HIIT' ? "bg-rose-50 text-rose-600" :
                          "bg-blue-50 text-blue-600"
                        )}>
                          {cls.category}
                        </Badge>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{cls.dayOfWeek}</span>
                      </div>
                      <CardTitle className="text-3xl font-bold font-display text-slate-900 tracking-tight">{cls.name}</CardTitle>
                      <CardDescription className="font-medium text-slate-500 serif italic">with {cls.instructor}</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 pt-4">
                      <div className="space-y-8">
                        <div className="flex items-center gap-4 text-sm font-bold text-slate-700">
                          <div className="p-3 bg-slate-50 rounded-2xl">
                            <Calendar className="w-5 h-5 text-slate-400" />
                          </div>
                          <span className="tracking-tight">{cls.startTime} - {cls.endTime}</span>
                        </div>
                        <div className="space-y-4">
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                            <span>Attendance</span>
                            <span className="text-slate-900">{cls.enrolled} / {cls.capacity}</span>
                          </div>
                          <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className={cn(
                                "h-full rounded-full transition-all duration-1000",
                                (cls.enrolled / cls.capacity) > 0.8 ? "bg-rose-500" : "bg-slate-900"
                              )}
                              style={{ width: `${(cls.enrolled / cls.capacity) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <Button variant="outline" className="flex-1 rounded-2xl border-slate-200 font-bold text-xs h-12 hover:bg-slate-50 transition-all" size="sm">Manage Attendance</Button>
                          <Button 
                            variant="outline" 
                            className="rounded-2xl border-red-100 text-red-500 hover:bg-red-50 hover:border-red-200 font-bold text-xs h-12 w-12 flex items-center justify-center transition-all" 
                            size="icon"
                            onClick={() => handleDeleteClass(cls.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="space-y-12 animate-in fade-in slide-up duration-1000">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-3 tracking-tight">Inventory & Stock</h1>
                  <p className="text-slate-500 font-medium text-lg serif italic">Track equipment, supplements, and gym supplies.</p>
                </div>
                <Button 
                  onClick={() => setIsInventoryModalOpen(true)}
                  className="bg-slate-900 hover:bg-slate-800 rounded-2xl shadow-2xl shadow-slate-200 px-8 h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                {inventory.map((item, idx) => (
                  <Card key={item.id} className={cn(
                    "border-none glass-card premium-shadow hover:shadow-2xl hover:-translate-y-2 transition-all duration-700 rounded-[2.5rem] overflow-hidden animate-in fade-in slide-up",
                    `stagger-${(idx % 4) + 1}`
                  )}>
                    <div className={cn(
                      "h-3",
                      item.stock <= item.minStock ? "bg-rose-500" : "bg-slate-900"
                    )}></div>
                    <CardHeader className="p-8 pb-4">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <CardTitle className="text-3xl font-bold font-display text-slate-900 tracking-tight">{item.name}</CardTitle>
                          <CardDescription className="font-bold text-[10px] uppercase tracking-[0.2em] text-slate-400 mt-1">{item.category}</CardDescription>
                        </div>
                        <Badge className={cn(
                          "font-bold text-[10px] uppercase tracking-widest px-4 py-1.5 rounded-full border-none shadow-sm",
                          item.stock <= item.minStock ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-600"
                        )}>
                          {item.stock} Units
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-8 pt-4">
                      <div className="space-y-8">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="p-5 bg-slate-50/50 rounded-[1.5rem] border border-slate-100/50">
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2">Price</p>
                            <p className="text-xl font-bold text-slate-900 tracking-tight">{formatCurrency(item.price)}</p>
                          </div>
                          <div className="p-5 bg-slate-50/50 rounded-[1.5rem] border border-slate-100/50">
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2">Cost</p>
                            <p className="text-xl font-bold text-slate-900 tracking-tight">{formatCurrency(item.cost)}</p>
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <Button variant="outline" className="flex-1 rounded-2xl border-slate-200 font-bold text-xs h-12 hover:bg-slate-50 transition-all" size="sm">Restock</Button>
                          <Button 
                            variant="outline" 
                            className="rounded-2xl border-red-100 text-red-500 hover:bg-red-50 hover:border-red-200 font-bold text-xs h-12 w-12 flex items-center justify-center transition-all" 
                            size="icon"
                            onClick={() => handleDeleteItem(item.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'expenses' && (
            <div className="space-y-12 animate-in fade-in slide-up duration-1000">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-3 tracking-tight">Expense Tracking</h1>
                  <p className="text-slate-500 font-medium text-lg serif italic">Monitor and record gym operational expenses.</p>
                </div>
                <div className="flex flex-wrap gap-4">
                  <Button 
                    onClick={() => setIsExpenseModalOpen(true)}
                    className="bg-slate-900 hover:bg-slate-800 rounded-2xl shadow-2xl shadow-slate-200 px-8 h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Record Expense
                  </Button>
                </div>
              </div>
              
              <Card className="border-none glass-card premium-shadow rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 pb-0">
                  <CardTitle className="text-xl font-bold tracking-tight">Recent Expenses</CardTitle>
                </CardHeader>
                <CardContent className="p-0 mt-6">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50/30 border-slate-100 hover:bg-slate-50/30">
                          <TableHead className="px-10 py-6 font-bold text-slate-400 uppercase tracking-widest text-[10px]">Date</TableHead>
                          <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Description</TableHead>
                          <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Category</TableHead>
                          <TableHead className="text-right px-10 font-bold text-slate-400 uppercase tracking-widest text-[10px]">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {transactions
                          .filter(tx => tx.type === 'Expense')
                          .map((tx) => (
                            <TableRow key={tx.id} className="border-slate-50 hover:bg-slate-50/50 transition-all duration-300">
                              <TableCell className="px-10 py-6 text-sm font-bold text-slate-600">{formatDate(tx.date)}</TableCell>
                              <TableCell className="font-bold text-slate-900">{tx.description}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border-slate-200 text-slate-500">
                                  {tx.category}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right px-10 font-bold text-lg text-rose-600">
                                -{formatCurrency(tx.amount)}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'finance' && (
            <div className="space-y-12 animate-in fade-in slide-up duration-1000">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
                <div>
                  <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-3 tracking-tight">Financial Reports</h1>
                  <p className="text-slate-500 font-medium text-lg serif italic">Track revenue, expenses, and net profitability.</p>
                </div>
                <Button variant="outline" onClick={() => exportToExcel(transactions, 'Financial_Report')} className="rounded-2xl border-slate-200 h-12 px-6 font-bold hover:bg-slate-50 transition-all">
                  <Download className="w-4 h-4 mr-2" />
                  Export Statement
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <Card className="border-none glass-card premium-shadow rounded-[2.5rem] overflow-hidden lg:col-span-2">
                  <CardHeader className="p-10 pb-0">
                    <CardTitle className="text-3xl font-bold font-display text-slate-900 tracking-tight">Transaction History</CardTitle>
                    <CardDescription className="font-medium text-slate-500 serif italic">Recent financial activities and payments.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0 mt-10">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-slate-50/30 border-slate-100 hover:bg-slate-50/30">
                            <TableHead className="px-10 py-6 font-bold text-slate-400 uppercase tracking-widest text-[10px]">Date</TableHead>
                            <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Description</TableHead>
                            <TableHead className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Type</TableHead>
                            <TableHead className="text-right px-10 font-bold text-slate-400 uppercase tracking-widest text-[10px]">Amount</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {transactions.map((tx) => (
                            <TableRow key={tx.id} className="border-slate-50 hover:bg-slate-50/50 transition-all duration-300 group">
                              <TableCell className="px-10 py-6 text-sm font-bold text-slate-600 tracking-tight">{formatDate(tx.date)}</TableCell>
                              <TableCell className="font-bold text-slate-900 tracking-tight">
                                <div className="flex items-center gap-3">
                                  {tx.description}
                                  {tx.category === 'Refund' && (
                                    <Button 
                                      variant="ghost" 
                                      size="icon-sm" 
                                      className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-900"
                                      onClick={() => openEditTransaction(tx)}
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </Button>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge className={cn(
                                  "font-bold text-[10px] uppercase tracking-widest px-4 py-1.5 rounded-full border-none shadow-sm",
                                  tx.type === 'Revenue' ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                                )}>
                                  {tx.type}
                                </Badge>
                              </TableCell>
                              <TableCell className={cn(
                                "text-right px-10 font-bold text-lg tracking-tight",
                                tx.type === 'Revenue' ? "text-emerald-600" : "text-rose-600"
                              )}>
                                {tx.type === 'Revenue' ? '+' : '-'}{formatCurrency(tx.amount)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-10">
                  <Card className="border-none shadow-2xl shadow-slate-200 rounded-[3rem] overflow-hidden bg-slate-900 text-white relative group">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                    <CardContent className="p-10 relative z-10">
                      <div className="p-4 bg-white/10 rounded-2xl w-fit mb-8 shadow-xl">
                        <TrendingUp className="w-8 h-8 text-white" />
                      </div>
                      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-3">Total Revenue</p>
                      <h3 className="text-5xl font-bold font-display tracking-tight">{formatCurrency(totalRevenue)}</h3>
                      <div className="mt-10 pt-10 border-t border-white/10 flex justify-between items-center">
                        <span className="text-slate-400 text-xs font-medium">vs Last Month</span>
                        <Badge className="bg-white/10 text-white border-none font-bold text-[10px] px-3 py-1">+12.5%</Badge>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border-none glass-card premium-shadow rounded-[3rem] overflow-hidden group">
                    <CardContent className="p-10">
                      <div className="p-4 bg-rose-50 rounded-2xl w-fit mb-8 shadow-sm transition-transform group-hover:scale-110">
                        <TrendingDown className="w-8 h-8 text-rose-600" />
                      </div>
                      <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-3">Total Expenses</p>
                      <h3 className="text-5xl font-bold font-display text-slate-900 tracking-tight">{formatCurrency(totalExpenses)}</h3>
                      <div className="mt-10 pt-10 border-t border-slate-100 flex justify-between items-center">
                        <span className="text-slate-400 text-xs font-medium">vs Last Month</span>
                        <Badge className="bg-rose-50 text-rose-600 border-none font-bold text-[10px] px-3 py-1">+2.1%</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modals */}
      <Dialog open={isExpenseModalOpen} onOpenChange={setIsExpenseModalOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-[2rem] p-0 overflow-hidden flex flex-col max-h-[90vh]">
          <DialogHeader className="p-8 pb-4">
            <DialogTitle className="text-2xl font-bold font-display tracking-tight">Record Expense</DialogTitle>
            <DialogDescription className="font-medium text-slate-500">
              Enter the details for the new gym expense.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-8 py-4 space-y-6">
            <div className="grid gap-2">
              <Label htmlFor="expense-desc" className="font-bold text-xs uppercase tracking-widest text-slate-400">Description</Label>
              <Input
                id="expense-desc"
                value={newExpense.description}
                onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                className="rounded-xl border-slate-200"
                placeholder="e.g. WiFi Bill April"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expense-amount" className="font-bold text-xs uppercase tracking-widest text-slate-400">Amount (₹)</Label>
              <Input
                id="expense-amount"
                type="number"
                value={newExpense.amount}
                onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                className="rounded-xl border-slate-200"
                placeholder="0.00"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expense-category" className="font-bold text-xs uppercase tracking-widest text-slate-400">Category</Label>
              <Select 
                value={newExpense.category} 
                onValueChange={(value: any) => setNewExpense({ ...newExpense, category: value })}
              >
                <SelectTrigger id="expense-category" className="rounded-xl border-slate-200">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200">
                  <SelectItem value="Maintenance">Maintenance</SelectItem>
                  <SelectItem value="EB">EB (Electricity Bill)</SelectItem>
                  <SelectItem value="Rent">Rent</SelectItem>
                  <SelectItem value="Trainer Salary">Trainer Salary</SelectItem>
                  <SelectItem value="New Equipment">New Equipment</SelectItem>
                  <SelectItem value="Toiletries">Toiletries</SelectItem>
                  <SelectItem value="Perfume">Perfume</SelectItem>
                  <SelectItem value="WiFi">WiFi</SelectItem>
                  <SelectItem value="Others">Others</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="expense-date" className="font-bold text-xs uppercase tracking-widest text-slate-400">Date</Label>
              <Input
                id="expense-date"
                type="date"
                value={newExpense.date}
                onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                className="rounded-xl border-slate-200"
              />
            </div>
          </div>
          <DialogFooter className="p-8 pt-4">
            <Button onClick={handleAddExpense} className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]">
              Record Expense
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isMemberModalOpen} onOpenChange={setIsMemberModalOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-[2rem] p-0 overflow-hidden flex flex-col max-h-[90vh]">
          <DialogHeader className="p-8 pb-4">
            <DialogTitle className="text-2xl font-bold font-display tracking-tight">Add New Member</DialogTitle>
            <DialogDescription className="font-medium text-slate-500">
              Enter the details for the new gym member.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-8 py-4 space-y-6">
            <div className="grid gap-2">
              <Label htmlFor="name" className="font-bold text-xs uppercase tracking-widest text-slate-400">Full Name</Label>
              <Input
                id="name"
                value={newMember.name}
                onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                className="rounded-xl border-slate-200"
                placeholder="John Doe"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email" className="font-bold text-xs uppercase tracking-widest text-slate-400">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={newMember.email}
                onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                className="rounded-xl border-slate-200"
                placeholder="john@example.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone" className="font-bold text-xs uppercase tracking-widest text-slate-400">Phone Number</Label>
              <Input
                id="phone"
                value={newMember.phone}
                onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                className="rounded-xl border-slate-200"
                placeholder="+1 (555) 000-0000"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="plan" className="font-bold text-xs uppercase tracking-widest text-slate-400">Membership Plan</Label>
              <Select 
                value={newMember.membershipType} 
                onValueChange={(value: any) => setNewMember({ ...newMember, membershipType: value })}
              >
                <SelectTrigger className="rounded-xl border-slate-200">
                  <SelectValue placeholder="Select a plan" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200">
                  <SelectGroup>
                    <SelectLabel>Gym Packages</SelectLabel>
                    <SelectItem value="Gym - Quarterly">3 Months (Quarterly) - ₹4,000</SelectItem>
                    <SelectItem value="Gym - Half Yearly">6 Months (HY) - ₹7,500</SelectItem>
                    <SelectItem value="Gym - Annual">Annual - ₹14,000</SelectItem>
                  </SelectGroup>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>Couples Packages</SelectLabel>
                    <SelectItem value="Couples - Quarterly">3 Months - ₹7,000</SelectItem>
                    <SelectItem value="Couples - Half Yearly">6 Months - ₹13,000</SelectItem>
                    <SelectItem value="Couples - Annual">Annual - ₹25,000</SelectItem>
                  </SelectGroup>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>Group Class</SelectLabel>
                    <SelectItem value="Group Class - Monthly">Monthly - ₹2,000</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="p-8 pt-4">
            <Button onClick={handleAddMember} className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]">
              Add Member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditMemberModalOpen} onOpenChange={setIsEditMemberModalOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-[2rem] p-0 overflow-hidden flex flex-col max-h-[90vh]">
          <DialogHeader className="p-8 pb-4">
            <DialogTitle className="text-2xl font-bold font-display tracking-tight">Manage Member</DialogTitle>
            <DialogDescription className="font-medium text-slate-500">
              Update member details or status.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-8 py-4 space-y-6">
            {editingMember && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="edit-name" className="font-bold text-xs uppercase tracking-widest text-slate-400">Full Name</Label>
                  <Input
                    id="edit-name"
                    value={editingMember.name}
                    onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                    className="rounded-xl border-slate-200"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-email" className="font-bold text-xs uppercase tracking-widest text-slate-400">Email Address</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editingMember.email}
                    onChange={(e) => setEditingMember({ ...editingMember, email: e.target.value })}
                    className="rounded-xl border-slate-200"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-phone" className="font-bold text-xs uppercase tracking-widest text-slate-400">Phone Number</Label>
                  <Input
                    id="edit-phone"
                    value={editingMember.phone}
                    onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })}
                    className="rounded-xl border-slate-200"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-plan" className="font-bold text-xs uppercase tracking-widest text-slate-400">Membership Plan</Label>
                  <Select 
                    value={editingMember.membershipType} 
                    onValueChange={(value: any) => setEditingMember({ ...editingMember, membershipType: value })}
                  >
                    <SelectTrigger className="rounded-xl border-slate-200">
                      <SelectValue placeholder="Select a plan" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-200">
                      <SelectGroup>
                        <SelectLabel>Gym Packages</SelectLabel>
                        <SelectItem value="Gym - Quarterly">3 Months (Quarterly)</SelectItem>
                        <SelectItem value="Gym - Half Yearly">6 Months (HY)</SelectItem>
                        <SelectItem value="Gym - Annual">Annual</SelectItem>
                      </SelectGroup>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>Couples Packages</SelectLabel>
                        <SelectItem value="Couples - Quarterly">3 Months</SelectItem>
                        <SelectItem value="Couples - Half Yearly">6 Months</SelectItem>
                        <SelectItem value="Couples - Annual">Annual</SelectItem>
                      </SelectGroup>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>Group Class</SelectLabel>
                        <SelectItem value="Group Class - Monthly">Monthly</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-status" className="font-bold text-xs uppercase tracking-widest text-slate-400">Status</Label>
                  <Select 
                    value={editingMember.status} 
                    onValueChange={(value: any) => setEditingMember({ ...editingMember, status: value })}
                  >
                    <SelectTrigger className="rounded-xl border-slate-200">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-200">
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>
          <DialogFooter className="p-8 pt-4 flex-col gap-3 sm:flex-col">
            <Button onClick={handleUpdateMember} className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]">
              Update Member
            </Button>
            <Button 
              variant="outline" 
              onClick={() => editingMember && handleDeleteMember(editingMember.id, editingMember.name)} 
              className="w-full border-red-100 text-red-600 hover:bg-red-50 hover:border-red-200 rounded-xl h-12 font-bold transition-all"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isClassModalOpen} onOpenChange={setIsClassModalOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-[2rem] p-0 overflow-hidden flex flex-col max-h-[90vh]">
          <DialogHeader className="p-8 pb-4">
            <DialogTitle className="text-2xl font-bold font-display tracking-tight">Add New Class</DialogTitle>
            <DialogDescription className="font-medium text-slate-500">
              Schedule a new fitness class.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-8 py-4 space-y-6">
            <div className="grid gap-2">
              <Label htmlFor="className" className="font-bold text-xs uppercase tracking-widest text-slate-400">Class Name</Label>
              <Input
                id="className"
                value={newClass.name}
                onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                className="rounded-xl border-slate-200"
                placeholder="Morning Yoga"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="instructor" className="font-bold text-xs uppercase tracking-widest text-slate-400">Instructor</Label>
              <Input
                id="instructor"
                value={newClass.instructor}
                onChange={(e) => setNewClass({ ...newClass, instructor: e.target.value })}
                className="rounded-xl border-slate-200"
                placeholder="Sarah Wilson"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="startTime" className="font-bold text-xs uppercase tracking-widest text-slate-400">Start Time</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={newClass.startTime}
                  onChange={(e) => setNewClass({ ...newClass, startTime: e.target.value })}
                  className="rounded-xl border-slate-200"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="endTime" className="font-bold text-xs uppercase tracking-widest text-slate-400">End Time</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={newClass.endTime}
                  onChange={(e) => setNewClass({ ...newClass, endTime: e.target.value })}
                  className="rounded-xl border-slate-200"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="day" className="font-bold text-xs uppercase tracking-widest text-slate-400">Day of Week</Label>
              <Select 
                value={newClass.dayOfWeek} 
                onValueChange={(value) => setNewClass({ ...newClass, dayOfWeek: value })}
              >
                <SelectTrigger className="rounded-xl border-slate-200">
                  <SelectValue placeholder="Select a day" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                    <SelectItem key={day} value={day}>{day}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category" className="font-bold text-xs uppercase tracking-widest text-slate-400">Category</Label>
              <Select 
                value={newClass.category} 
                onValueChange={(value: any) => setNewClass({ ...newClass, category: value })}
              >
                <SelectTrigger className="rounded-xl border-slate-200">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200">
                  {['Yoga', 'HIIT', 'Strength', 'Cardio', 'Pilates'].map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="p-8 pt-4">
            <Button onClick={handleAddClass} className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]">
              Add Class
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isInventoryModalOpen} onOpenChange={setIsInventoryModalOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-[2rem] p-0 overflow-hidden flex flex-col max-h-[90vh]">
          <DialogHeader className="p-8 pb-4">
            <DialogTitle className="text-2xl font-bold font-display tracking-tight">Add Inventory Item</DialogTitle>
            <DialogDescription className="font-medium text-slate-500">
              Add a new item to your gym inventory.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-8 py-4 space-y-6">
            <div className="grid gap-2">
              <Label htmlFor="itemName" className="font-bold text-xs uppercase tracking-widest text-slate-400">Item Name</Label>
              <Input
                id="itemName"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="rounded-xl border-slate-200"
                placeholder="Protein Powder"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="itemCategory" className="font-bold text-xs uppercase tracking-widest text-slate-400">Category</Label>
              <Select 
                value={newItem.category} 
                onValueChange={(value: any) => setNewItem({ ...newItem, category: value })}
              >
                <SelectTrigger className="rounded-xl border-slate-200">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200">
                  {['Equipment', 'Supplements', 'Apparel', 'Beverages'].map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="stock" className="font-bold text-xs uppercase tracking-widest text-slate-400">Initial Stock</Label>
                <Input
                  id="stock"
                  type="number"
                  value={newItem.stock}
                  onChange={(e) => setNewItem({ ...newItem, stock: parseInt(e.target.value) })}
                  className="rounded-xl border-slate-200"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="minStock" className="font-bold text-xs uppercase tracking-widest text-slate-400">Min Stock Alert</Label>
                <Input
                  id="minStock"
                  type="number"
                  value={newItem.minStock}
                  onChange={(e) => setNewItem({ ...newItem, minStock: parseInt(e.target.value) })}
                  className="rounded-xl border-slate-200"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="price" className="font-bold text-xs uppercase tracking-widest text-slate-400">Selling Price</Label>
                <Input
                  id="price"
                  type="number"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: parseFloat(e.target.value) })}
                  className="rounded-xl border-slate-200"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cost" className="font-bold text-xs uppercase tracking-widest text-slate-400">Cost Price</Label>
                <Input
                  id="cost"
                  type="number"
                  value={newItem.cost}
                  onChange={(e) => setNewItem({ ...newItem, cost: parseFloat(e.target.value) })}
                  className="rounded-xl border-slate-200"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="p-8 pt-4">
            <Button onClick={handleAddItem} className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl h-12 font-bold transition-all hover:scale-[1.02] active:scale-[0.98]">
              Add Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <Dialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] p-10 text-center">
          <DialogHeader>
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Trash2 className="w-10 h-10 text-red-500" />
            </div>
            <DialogTitle className="text-2xl font-bold font-display tracking-tight text-center">
              {confirmConfig?.title || "Are you sure?"}
            </DialogTitle>
            <DialogDescription className="text-slate-500 font-medium text-center pt-2">
              {confirmConfig?.description || "This action cannot be undone."}
            </DialogDescription>
            {confirmConfig?.showRefundInput && (
              <div className="mt-6 p-6 bg-slate-50 rounded-[2rem] border border-slate-100 text-left space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center space-x-3">
                  <Checkbox 
                    id="refund" 
                    checked={isRefund} 
                    onCheckedChange={(checked) => setIsRefund(!!checked)}
                    className="data-checked:bg-slate-900 data-checked:border-slate-900"
                  />
                  <Label htmlFor="refund" className="text-sm font-bold text-slate-700 cursor-pointer">Returning money to member?</Label>
                </div>
                
                {isRefund && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                    <Label htmlFor="refundAmount" className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Amount Returned (₹)</Label>
                    <Input 
                      id="refundAmount"
                      type="number"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      className="rounded-xl border-slate-200 bg-white h-12 font-bold text-lg"
                      placeholder="Enter amount (e.g. 2000)"
                    />
                    <p className="text-[10px] text-slate-400 font-medium italic">Enter the actual amount returned to update financial records.</p>
                  </div>
                )}
              </div>
            )}
          </DialogHeader>
          <DialogFooter className="flex flex-col sm:flex-col gap-3 mt-8">
            <Button 
              variant="destructive" 
              onClick={() => {
                confirmConfig?.onConfirm(isRefund ? (parseFloat(refundAmount) || 0) : 0);
                setIsConfirmDialogOpen(false);
              }}
              className="w-full bg-red-600 hover:bg-red-700 text-white rounded-2xl h-14 font-bold text-lg shadow-xl shadow-red-100 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              {confirmConfig?.actionLabel || "Confirm"}
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => setIsConfirmDialogOpen(false)}
              className="w-full rounded-2xl h-14 font-bold text-slate-500 hover:bg-slate-50 transition-all"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Edit Transaction Modal */}
      <Dialog open={isEditTransactionModalOpen} onOpenChange={setIsEditTransactionModalOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] p-0 overflow-hidden">
          <DialogHeader className="p-10 pb-4">
            <DialogTitle className="text-2xl font-bold font-display tracking-tight">Edit Refund Amount</DialogTitle>
            <DialogDescription className="font-medium text-slate-500">
              Update the cash returned amount for this transaction.
            </DialogDescription>
          </DialogHeader>
          <div className="p-10 pt-4 space-y-6">
            <div className="space-y-3">
              <Label className="text-sm font-bold text-slate-700 ml-1">Refund Amount (₹)</Label>
              <Input 
                type="number"
                value={editTransactionAmount}
                onChange={(e) => setEditTransactionAmount(e.target.value)}
                placeholder="0.00"
                className="h-14 bg-slate-50/50 border-slate-100 rounded-2xl focus-visible:ring-slate-900 focus-visible:bg-white transition-all font-bold text-lg"
              />
            </div>
          </div>
          <DialogFooter className="p-10 pt-4">
            <Button 
              onClick={handleEditTransaction}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-2xl h-14 font-bold shadow-xl shadow-slate-200 transition-all active:scale-[0.98]"
            >
              Update Amount
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ title, value, trend, icon: Icon, color }: { title: string, value: string, trend: string, icon: any, color: string }) {
  const colors: Record<string, string> = {
    indigo: "bg-slate-900 text-white",
    emerald: "bg-emerald-500 text-white",
    amber: "bg-amber-500 text-white",
    blue: "bg-blue-500 text-white",
  };

  return (
    <Card className="border-none glass-card premium-shadow hover:shadow-2xl hover:-translate-y-2 transition-all duration-700 rounded-[2.5rem] overflow-hidden group">
      <CardContent className="p-8">
        <div className="flex items-center justify-between mb-8">
          <div className={cn("p-4 rounded-2xl transition-all duration-700 group-hover:scale-110 group-hover:rotate-3 shadow-lg", colors[color])}>
            <Icon className="w-6 h-6" />
          </div>
          <Badge variant="secondary" className="bg-slate-100/50 text-slate-500 font-bold text-[10px] uppercase tracking-widest px-4 py-1.5 rounded-full border-none">
            {trend}
          </Badge>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2">{title}</p>
          <h3 className="text-4xl font-bold text-slate-900 font-display tracking-tight">{value}</h3>
        </div>
      </CardContent>
    </Card>
  );
}
