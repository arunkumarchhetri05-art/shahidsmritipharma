"use client";

import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  Plus, 
  Search, 
  Building2, 
  Phone, 
  Mail, 
  User, 
  Receipt, 
  CheckCircle2, 
  XCircle, 
  Edit3, 
  Trash2, 
  Loader2, 
  ShieldAlert, 
  RefreshCw,
  Percent
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import type { Location } from '@/lib/types';

export default function LocationsSettingsPage() {
  const { hasPermission, role } = useAuth();
  const { toast } = useToast();

  const canEdit = hasPermission('settings', 'edit') || hasPermission('inventory', 'edit');
  const canDelete = hasPermission('settings', 'delete') || role === 'admin';

  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [saving, setSaving] = useState(false);

  // Form states
  const [formName, setFormName] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formContactPerson, setFormContactPerson] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formTaxRate, setFormTaxRate] = useState<string>('');
  const [formIsActive, setFormIsActive] = useState(true);

  // Delete dialog state
  const [deletingLocation, setDeletingLocation] = useState<Location | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchLocations = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/locations');
      if (!res.ok) throw new Error('Failed to load branches & locations');
      const data = await res.json();
      setLocations(data);
    } catch (err: any) {
      toast({
        title: 'Error loading locations',
        description: err.message || 'Could not fetch branches',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const openCreateDialog = () => {
    setEditingLocation(null);
    setFormName('');
    setFormAddress('');
    setFormContactPerson('');
    setFormPhone('');
    setFormEmail('');
    setFormTaxRate('');
    setFormIsActive(true);
    setIsDialogOpen(true);
  };

  const openEditDialog = (loc: Location) => {
    setEditingLocation(loc);
    setFormName(loc.name);
    setFormAddress(loc.address || '');
    setFormContactPerson(loc.contactPerson || '');
    setFormPhone(loc.phone || '');
    setFormEmail(loc.email || '');
    setFormTaxRate(loc.taxRate !== undefined && loc.taxRate !== null ? String(loc.taxRate) : '');
    setFormIsActive(loc.isActive);
    setIsDialogOpen(true);
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Branch name is required',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);
      const payload: Partial<Location> & { id?: string } = {
        name: formName.trim(),
        address: formAddress.trim() || undefined,
        contactPerson: formContactPerson.trim() || undefined,
        phone: formPhone.trim() || undefined,
        email: formEmail.trim() || undefined,
        isActive: formIsActive,
        taxRate: formTaxRate !== '' ? parseFloat(formTaxRate) : undefined,
      };

      if (editingLocation) {
        payload.id = editingLocation.id;
        const res = await fetch('/api/locations', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Failed to update branch');
        toast({
          title: 'Branch Updated',
          description: `Location "${payload.name}" updated successfully.`,
        });
      } else {
        const res = await fetch('/api/locations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Failed to create branch');
        toast({
          title: 'Branch Created',
          description: `Location "${payload.name}" created successfully.`,
        });
      }

      setIsDialogOpen(false);
      await fetchLocations();
    } catch (err: any) {
      toast({
        title: 'Error saving location',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (loc: Location) => {
    setDeletingLocation(loc);
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingLocation) return;
    try {
      setDeleting(true);
      const res = await fetch(`/api/locations?id=${encodeURIComponent(deletingLocation.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete branch');
      }
      toast({
        title: 'Branch Deleted',
        description: `Location "${deletingLocation.name}" removed successfully.`,
      });
      setIsDeleteDialogOpen(false);
      setDeletingLocation(null);
      await fetchLocations();
    } catch (err: any) {
      toast({
        title: 'Delete Failed',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  const filteredLocations = locations.filter((loc) => {
    const q = searchQuery.toLowerCase();
    return (
      loc.name.toLowerCase().includes(q) ||
      (loc.address && loc.address.toLowerCase().includes(q)) ||
      (loc.contactPerson && loc.contactPerson.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Role Alert Banner if read only */}
      {!canEdit && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-900 dark:text-amber-200">
          <ShieldAlert className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <div className="text-sm">
            <span className="font-semibold">Read-Only Mode:</span> Your role (
            <span className="font-mono font-bold uppercase">{role}</span>) does not have
            permission to modify store locations. Management and Administrator permissions are required.
          </div>
        </div>
      )}

      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search branches by name, city, or contact..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-background"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchLocations}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {canEdit && (
            <Button
              size="sm"
              onClick={openCreateDialog}
              className="gap-1.5 bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Add Branch
            </Button>
          )}
        </div>
      </div>

      {/* Locations Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mb-3 text-primary" />
          <p className="text-sm font-medium">Loading branches and locations...</p>
        </div>
      ) : filteredLocations.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
              <MapPin className="h-6 w-6" />
            </div>
            <h3 className="font-semibold text-lg">No branches found</h3>
            <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-4">
              {searchQuery
                ? 'No branches match your search criteria. Try a different query.'
                : 'No store locations or warehouses are configured yet.'}
            </p>
            {canEdit && !searchQuery && (
              <Button onClick={openCreateDialog} size="sm" className="gap-1.5">
                <Plus className="h-4 w-4" />
                Add First Branch
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLocations.map((loc) => (
            <Card
              key={loc.id}
              className="relative overflow-hidden transition-all duration-200 hover:shadow-md hover:border-primary/40 flex flex-col justify-between"
            >
              <div>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-10 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base font-bold leading-tight">
                          {loc.name}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground font-mono mt-0.5">
                          ID: {loc.id}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={loc.isActive ? 'default' : 'secondary'}
                      className={
                        loc.isActive
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                          : 'bg-muted text-muted-foreground'
                      }
                    >
                      {loc.isActive ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <XCircle className="h-3 w-3" /> Inactive
                        </span>
                      )}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 text-xs pt-0">
                  {/* Address */}
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 mt-0.5 text-primary flex-shrink-0" />
                    <span className="line-clamp-2 text-foreground/90">
                      {loc.address || <span className="italic text-muted-foreground">No address specified</span>}
                    </span>
                  </div>

                  {/* Contact info */}
                  <div className="grid grid-cols-1 gap-1.5 pt-1 border-t border-border/50">
                    {loc.contactPerson && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <User className="h-3.5 w-3.5 flex-shrink-0" />
                        <span>{loc.contactPerson}</span>
                      </div>
                    )}
                    {loc.phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="font-mono">{loc.phone}</span>
                      </div>
                    )}
                    {loc.email && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="truncate">{loc.email}</span>
                      </div>
                    )}
                  </div>

                  {/* Branch Specific Tax Rate */}
                  <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Percent className="h-3.5 w-3.5 text-primary" /> Branch Tax Rate:
                    </span>
                    {loc.taxRate !== undefined && loc.taxRate !== null ? (
                      <Badge variant="outline" className="font-mono text-xs bg-primary/5 text-primary border-primary/30">
                        {loc.taxRate}% Specific
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="font-mono text-[11px] text-muted-foreground">
                        System Default
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </div>

              {/* Card Footer Actions */}
              <div className="p-3 pt-0 border-t border-border/40 mt-3 flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEditDialog(loc)}
                  disabled={!canEdit}
                  className="h-8 text-xs gap-1"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {canEdit ? 'Edit' : 'View'}
                </Button>
                {canDelete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => confirmDelete(loc)}
                    className="h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Location Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              {editingLocation ? 'Edit Branch Location' : 'Add New Branch Location'}
            </DialogTitle>
            <DialogDescription>
              Configure branch details, contact points, and location-specific VAT/tax overrides.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveLocation} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="locName" className="font-semibold text-xs">
                Branch / Warehouse Name *
              </Label>
              <Input
                id="locName"
                placeholder="e.g. Kathmandu Central Outlet, Warehouse B"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
                disabled={!canEdit || saving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="locAddress" className="font-semibold text-xs">
                Physical Address
              </Label>
              <Input
                id="locAddress"
                placeholder="Street address, city, district"
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
                disabled={!canEdit || saving}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="locContact" className="font-semibold text-xs">
                  Branch Manager / Contact Person
                </Label>
                <Input
                  id="locContact"
                  placeholder="Manager name"
                  value={formContactPerson}
                  onChange={(e) => setFormContactPerson(e.target.value)}
                  disabled={!canEdit || saving}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="locPhone" className="font-semibold text-xs">
                  Contact Phone
                </Label>
                <Input
                  id="locPhone"
                  placeholder="+977-..."
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  disabled={!canEdit || saving}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="locEmail" className="font-semibold text-xs">
                  Branch Email
                </Label>
                <Input
                  id="locEmail"
                  type="email"
                  placeholder="branch@company.com"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  disabled={!canEdit || saving}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="locTaxRate" className="font-semibold text-xs flex items-center justify-between">
                  <span>Branch Tax Rate (%)</span>
                  <span className="text-[10px] text-muted-foreground">Optional Override</span>
                </Label>
                <Input
                  id="locTaxRate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  placeholder="Leave empty for default"
                  value={formTaxRate}
                  onChange={(e) => setFormTaxRate(e.target.value)}
                  disabled={!canEdit || saving}
                />
              </div>
            </div>

            {/* Active Switch */}
            <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
              <div className="space-y-0.5">
                <Label className="text-xs font-semibold">Active Status</Label>
                <p className="text-[11px] text-muted-foreground">
                  Inactive branches are hidden from POS checkouts and sales points.
                </p>
              </div>
              <Switch
                checked={formIsActive}
                onCheckedChange={setFormIsActive}
                disabled={!canEdit || saving}
              />
            </div>

            <DialogFooter className="pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              {canEdit && (
                <Button type="submit" disabled={saving} className="gap-2">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingLocation ? 'Save Changes' : 'Create Location'}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Delete Branch Location?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete branch <strong>"{deletingLocation?.name}"</strong>?
              This action cannot be undone if stock or inventory is registered under this location.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting...' : 'Delete Branch'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
