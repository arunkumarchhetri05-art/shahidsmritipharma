"use client";

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  ShieldCheck, 
  ShieldAlert, 
  Plus, 
  Edit, 
  Trash2, 
  Check, 
  RotateCcw, 
  Lock, 
  Sliders, 
  KeyRound,
  UserCheck,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import type { User } from '@/lib/types';
import type { Role } from '@/lib/auth-permissions';

type SortKey = 'name' | 'email' | 'role' | 'isActive';
type SortDir = 'asc' | 'desc' | null;

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey | null; sortDir: SortDir }) {
  if (sortKey !== col) return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />;
  if (sortDir === 'asc')  return <ArrowUp   className="inline ml-1 h-3 w-3 text-blue-500" />;
  if (sortDir === 'desc') return <ArrowDown  className="inline ml-1 h-3 w-3 text-blue-500" />;
  return <ArrowUpDown className="inline ml-1 h-3 w-3 text-slate-300" />;
}

const ALL_ROLES: { id: Role; label: string; description: string }[] = [
  { id: 'admin', label: 'Administrator', description: 'Full system privileges and configuration control' },
  { id: 'manager', label: 'Manager', description: 'Operations management, stock approvals, and reporting' },
  { id: 'storekeeper', label: 'Storekeeper', description: 'Inventory inbound/outbound and physical stock control' },
  { id: 'cashier', label: 'Cashier', description: 'Point-of-Sale checkout and billing only' },
  { id: 'accountant', label: 'Accountant', description: 'Financial ledger, vouchers, and tax reporting' },
  { id: 'user', label: 'Standard User', description: 'View-only baseline operations' },
];

const MODULES = [
  { id: 'inventory', label: 'Inventory / Catalog' },
  { id: 'sales', label: 'POS & Sales' },
  { id: 'purchases', label: 'Purchases & Inbound' },
  { id: 'reports', label: 'Analytics & Reports' },
  { id: 'settings', label: 'System Settings' },
  { id: 'users', label: 'Users & Permissions' },
];

const ACTIONS = ['view', 'create', 'edit', 'delete'];

export default function UsersSettingsPage() {
  const { toast } = useToast();
  const { hasPermission, role } = useAuth();
  const canEditUsers = hasPermission('users', 'edit') || role === 'admin';

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);

  const handleSort = (key: SortKey) => {
    setSortKey(prev => {
      if (prev !== key) { setSortDir('asc'); return key; }
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? null : 'asc');
      return prev;
    });
  };

  // Matrix state: { module: { action: Role[] } }
  const [permissionMatrix, setPermissionMatrix] = useState<Record<string, Record<string, Role[]>>>({});
  const [defaultMatrix, setDefaultMatrix] = useState<Record<string, Record<string, Role[]>>>({});
  const [savingMatrix, setSavingMatrix] = useState(false);

  // User Dialog State
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<Role>('cashier');

  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersRes, permRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/permissions'),
      ]);

      if (usersRes.ok) {
        const u = await usersRes.json();
        setUsers(Array.isArray(u) ? u : []);
      }

      if (permRes.ok) {
        const p = await permRes.json();
        if (p.data) {
          setPermissionMatrix(p.data);
        }
        if (p.defaults) {
          setDefaultMatrix(p.defaults);
        }
      }
    } catch (err: any) {
      console.error('Error loading users data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle Add User
  const handleAddUser = async () => {
    if (!newUserName.trim() || !newUserEmail.trim()) {
      toast({ title: 'Validation Error', description: 'Name and email are required', variant: 'destructive' });
      return;
    }

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          role: newUserRole,
          isActive: true,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create user');
      }

      const created = await res.json();
      setUsers(prev => [...prev, created]);
      setIsAddUserOpen(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserRole('cashier');

      toast({
        title: 'User Created',
        description: `User "${created.name}" assigned role "${created.role}".`,
      });
    } catch (err: any) {
      toast({ title: 'Creation Failed', description: err.message, variant: 'destructive' });
    }
  };

  // Handle Edit User Role
  const handleUpdateUser = async () => {
    if (!editingUser) return;

    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingUser),
      });

      if (!res.ok) throw new Error('Failed to update user');
      const updated = await res.json();

      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      setIsEditUserOpen(false);
      setEditingUser(null);

      toast({
        title: 'User Updated',
        description: `Updated profile for "${updated.name}".`,
      });
    } catch (err: any) {
      toast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
    }
  };

  // Toggle permission role in matrix
  const handleTogglePermission = (module: string, action: string, targetRole: Role) => {
    if (!canEditUsers || targetRole === 'admin') return; // Admin always retains all permissions

    setPermissionMatrix(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      if (!updated[module]) updated[module] = {};
      if (!updated[module][action]) updated[module][action] = [];

      const list: Role[] = updated[module][action];
      if (list.includes(targetRole)) {
        updated[module][action] = list.filter(r => r !== targetRole);
      } else {
        updated[module][action] = [...list, targetRole];
      }

      return updated;
    });
  };

  // Save Matrix to /api/permissions
  const handleSaveMatrix = async () => {
    if (!canEditUsers) return;

    try {
      setSavingMatrix(true);
      const res = await fetch('/api/permissions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matrix: permissionMatrix }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save matrix');
      }

      toast({
        title: 'Permission Matrix Saved',
        description: 'Role access rules have been updated and synced with server middleware.',
      });
    } catch (err: any) {
      toast({ title: 'Save Failed', description: err.message, variant: 'destructive' });
    } finally {
      setSavingMatrix(false);
    }
  };

  // Reset Matrix to defaults
  const handleResetMatrix = () => {
    if (!confirm('Reset permission matrix back to system factory defaults?')) return;
    setPermissionMatrix(JSON.parse(JSON.stringify(defaultMatrix)));
    toast({ title: 'Matrix Reset', description: 'Permissions reverted to factory defaults. Click "Save Matrix Changes" to persist.' });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <span>Users, Roles & Permission Matrix</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Manage system team members, assign operational roles, and customize fine-grained module access rules.
        </p>
      </div>

      {!canEditUsers && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>View-Only Mode ({role.toUpperCase()}):</strong> Modifying user accounts and editing the Permission Matrix requires Administrator permission.
          </span>
        </div>
      )}

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            User Accounts ({users.length})
          </TabsTrigger>
          <TabsTrigger value="matrix" className="flex items-center gap-2">
            <KeyRound className="h-4 w-4" />
            Permission Matrix Editor
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: USERS LIST */}
        <TabsContent value="users" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-semibold">Registered Staff Accounts</h3>
              <p className="text-xs text-muted-foreground">Team members who can authenticate into the POS system.</p>
            </div>
            <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
              <DialogTrigger asChild>
                <Button size="sm" disabled={!canEditUsers}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add User
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New User Account</DialogTitle>
                  <DialogDescription>Create a team login and assign their initial role.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <Label>Full Name *</Label>
                    <Input placeholder="e.g. Ramesh Thapa" value={newUserName} onChange={e => setNewUserName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email / Login ID *</Label>
                    <Input placeholder="e.g. cashier1@pos.local" value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>System Role *</Label>
                    <Select value={newUserRole} onValueChange={(val: any) => setNewUserRole(val)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ALL_ROLES.map(r => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.label} ({r.id})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddUserOpen(false)}>Cancel</Button>
                  <Button onClick={handleAddUser}>Create Account</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="border shadow-sm">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 border-b border-slate-100">
                    {([
                      { key: 'name' as SortKey, label: 'User Name', cls: 'text-left' },
                      { key: 'email' as SortKey, label: 'Email / ID', cls: 'text-left' },
                      { key: 'role' as SortKey, label: 'Assigned Role', cls: 'text-left' },
                      { key: 'isActive' as SortKey, label: 'Status', cls: 'text-center' },
                    ] as { key: SortKey; label: string; cls: string }[]).map(col => (
                      <TableHead
                        key={col.key}
                        onClick={() => handleSort(col.key)}
                        className={`group cursor-pointer select-none whitespace-nowrap hover:text-blue-600 transition-colors ${col.cls} ${
                          sortKey === col.key ? 'text-blue-600 bg-blue-50/60 font-bold' : ''
                        }`}
                      >
                        {col.label}
                        <SortIcon col={col.key} sortKey={sortKey} sortDir={sortDir} />
                      </TableHead>
                    ))}
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-muted-foreground text-xs">
                        No user records found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    [...users]
                      .sort((a, b) => {
                        if (!sortKey || !sortDir) return 0;
                        const dir = sortDir === 'asc' ? 1 : -1;
                        switch (sortKey) {
                          case 'name': return dir * a.name.localeCompare(b.name);
                          case 'email': return dir * a.email.localeCompare(b.email);
                          case 'role': return dir * a.role.localeCompare(b.role);
                          case 'isActive': return dir * (Number(a.isActive) - Number(b.isActive));
                          default: return 0;
                        }
                      })
                      .map(u => (
                      <TableRow key={u.id}>
                        <TableCell className="font-semibold text-xs">{u.name}</TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={
                            u.role === 'admin' ? 'border-red-500 text-red-700 bg-red-50' :
                            u.role === 'manager' ? 'border-purple-500 text-purple-700 bg-purple-50' :
                            u.role === 'cashier' ? 'border-blue-500 text-blue-700 bg-blue-50' :
                            'border-slate-500 text-slate-700 bg-slate-50'
                          }>
                            {u.role.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className="bg-emerald-500/10 text-emerald-700 text-[10px]">Active</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            disabled={!canEditUsers}
                            onClick={() => { setEditingUser({ ...u }); setIsEditUserOpen(true); }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Edit User Dialog */}
          {editingUser && (
            <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Edit User Profile: {editingUser.name}</DialogTitle>
                  <DialogDescription>Modify role assignment or activation state.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <Label>Full Name</Label>
                    <Input value={editingUser.name} onChange={e => setEditingUser({ ...editingUser, name: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>System Role</Label>
                    <Select value={editingUser.role} onValueChange={(val: any) => setEditingUser({ ...editingUser, role: val })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ALL_ROLES.map(r => (
                          <SelectItem key={r.id} value={r.id}>{r.label} ({r.id})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded border">
                    <Label className="text-sm font-medium">Account Active</Label>
                    <Switch checked={editingUser.isActive} onCheckedChange={(val) => setEditingUser({ ...editingUser, isActive: val })} />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsEditUserOpen(false)}>Cancel</Button>
                  <Button onClick={handleUpdateUser}>Save Changes</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </TabsContent>

        {/* TAB 2: INTERACTIVE PERMISSION MATRIX */}
        <TabsContent value="matrix" className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-sm font-semibold">Fine-Grained Permission Matrix Editor</h3>
              <p className="text-xs text-muted-foreground">
                Control which roles can View, Create, Edit, or Delete across modules. Admin role unconditionally retains full access.
              </p>
            </div>
            {canEditUsers && (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleResetMatrix}>
                  <RotateCcw className="h-3.5 w-3.5 mr-1" />
                  Reset Defaults
                </Button>
                <Button size="sm" onClick={handleSaveMatrix} disabled={savingMatrix} className="bg-primary text-primary-foreground">
                  <Check className="h-3.5 w-3.5 mr-1" />
                  {savingMatrix ? 'Saving...' : 'Save Matrix Changes'}
                </Button>
              </div>
            )}
          </div>

          <Card className="border shadow-sm overflow-x-auto">
            <CardContent className="p-0">
              <Table className="text-xs">
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="w-40 font-bold">Module</TableHead>
                    <TableHead className="w-28 font-bold">Action</TableHead>
                    {ALL_ROLES.map(r => (
                      <TableHead key={r.id} className="text-center font-bold">
                        {r.label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MODULES.map(mod => {
                    const modPerms = permissionMatrix[mod.id] || {};

                    return ACTIONS.map((action, actionIdx) => {
                      const allowedRoles: Role[] = modPerms[action] || [];

                      return (
                        <TableRow key={`${mod.id}-${action}`} className={actionIdx === 0 ? "border-t-2" : ""}>
                          {actionIdx === 0 && (
                            <TableCell rowSpan={ACTIONS.length} className="font-semibold align-top border-r bg-muted/10">
                              {mod.label}
                            </TableCell>
                          )}
                          <TableCell className="font-mono text-muted-foreground uppercase text-[11px] border-r">
                            {action}
                          </TableCell>
                          {ALL_ROLES.map(r => {
                            const isAllowed = r.id === 'admin' || allowedRoles.includes(r.id);
                            const isAdmin = r.id === 'admin';

                            return (
                              <TableCell key={r.id} className="text-center">
                                <div className="flex items-center justify-center">
                                  <Checkbox 
                                    checked={isAllowed}
                                    disabled={!canEditUsers || isAdmin}
                                    onCheckedChange={() => handleTogglePermission(mod.id, action, r.id)}
                                    className={isAdmin ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
                                  />
                                </div>
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      );
                    });
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
