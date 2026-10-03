'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Location } from '@/lib/types';

export function LocationManager() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [newLocation, setNewLocation] = useState({
    name: '',
    address: '',
    contactPerson: '',
    phone: '',
    email: '',
    isActive: true
  });
  const { toast } = useToast();

  const fetchLocations = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/locations');
      if (response.ok) {
        const data = await response.json();
        setLocations(data);
      } else {
        throw new Error('Failed to fetch locations');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch locations',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const handleAddLocation = async () => {
    try {
      const response = await fetch('/api/locations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newLocation)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Location added successfully'
        });
        setIsAddDialogOpen(false);
        setNewLocation({
          name: '',
          address: '',
          contactPerson: '',
          phone: '',
          email: '',
          isActive: true
        });
        fetchLocations();
      } else {
        throw new Error('Failed to add location');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add location',
        variant: 'destructive'
      });
    }
  };

  const handleUpdateLocation = async () => {
    if (!editingLocation) return;

    try {
      const response = await fetch('/api/locations', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editingLocation)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Location updated successfully'
        });
        setIsEditDialogOpen(false);
        setEditingLocation(null);
        fetchLocations();
      } else {
        throw new Error('Failed to update location');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update location',
        variant: 'destructive'
      });
    }
  };

  const handleDeleteLocation = async (id: string) => {
    try {
      const response = await fetch(`/api/locations?id=${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Location deleted successfully'
        });
        fetchLocations();
      } else {
        throw new Error('Failed to delete location');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete location',
        variant: 'destructive'
      });
    }
  };

  const openEditDialog = (location: Location) => {
    setEditingLocation(location);
    setIsEditDialogOpen(true);
  };

  const toggleLocationStatus = async (id: string, isActive: boolean) => {
    try {
      const location = locations.find(loc => loc.id === id);
      if (!location) return;

      const updatedLocation = { ...location, isActive };

      const response = await fetch('/api/locations', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updatedLocation)
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `Location ${isActive ? 'activated' : 'deactivated'} successfully`
        });
        fetchLocations();
      } else {
        throw new Error('Failed to update location status');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update location status',
        variant: 'destructive'
      });
    }
  };

  if (loading) {
    return <div>Loading locations...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Location Management</span>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="default">Add Location</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Location</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location-name" className="text-right">
                    Name
                  </Label>
                  <Input
                    id="location-name"
                    value={newLocation.name}
                    onChange={(e) => setNewLocation({...newLocation, name: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location-address" className="text-right">
                    Address
                  </Label>
                  <Input
                    id="location-address"
                    value={newLocation.address}
                    onChange={(e) => setNewLocation({...newLocation, address: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location-contact" className="text-right">
                    Contact Person
                  </Label>
                  <Input
                    id="location-contact"
                    value={newLocation.contactPerson}
                    onChange={(e) => setNewLocation({...newLocation, contactPerson: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location-phone" className="text-right">
                    Phone
                  </Label>
                  <Input
                    id="location-phone"
                    value={newLocation.phone}
                    onChange={(e) => setNewLocation({...newLocation, phone: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location-email" className="text-right">
                    Email
                  </Label>
                  <Input
                    id="location-email"
                    type="email"
                    value={newLocation.email}
                    onChange={(e) => setNewLocation({...newLocation, email: e.target.value})}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location-active" className="text-right">
                    Active
                  </Label>
                  <div className="col-span-3">
                    <Switch
                      id="location-active"
                      checked={newLocation.isActive}
                      onCheckedChange={(checked) => setNewLocation({...newLocation, isActive: checked})}
                    />
                  </div>
                </div>
                <Button onClick={handleAddLocation}>Add Location</Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {locations.length === 0 ? (
          <p>No locations found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Contact Person</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {locations.map((location) => (
                <TableRow key={location.id}>
                  <TableCell>{location.name}</TableCell>
                  <TableCell>{location.address || 'N/A'}</TableCell>
                  <TableCell>{location.contactPerson || 'N/A'}</TableCell>
                  <TableCell>{location.phone || 'N/A'}</TableCell>
                  <TableCell>{location.email || 'N/A'}</TableCell>
                  <TableCell>
                    <Switch
                      checked={location.isActive}
                      onCheckedChange={(checked) => toggleLocationStatus(location.id, checked)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => openEditDialog(location)}
                      >
                        Edit
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDeleteLocation(location.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {/* Edit Location Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Location</DialogTitle>
          </DialogHeader>
          {editingLocation && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-location-name" className="text-right">
                  Name
                </Label>
                <Input
                  id="edit-location-name"
                  value={editingLocation.name}
                  onChange={(e) => setEditingLocation({...editingLocation, name: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-location-address" className="text-right">
                  Address
                </Label>
                <Input
                  id="edit-location-address"
                  value={editingLocation.address || ''}
                  onChange={(e) => setEditingLocation({...editingLocation, address: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-location-contact" className="text-right">
                  Contact Person
                </Label>
                <Input
                  id="edit-location-contact"
                  value={editingLocation.contactPerson || ''}
                  onChange={(e) => setEditingLocation({...editingLocation, contactPerson: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-location-phone" className="text-right">
                  Phone
                </Label>
                <Input
                  id="edit-location-phone"
                  value={editingLocation.phone || ''}
                  onChange={(e) => setEditingLocation({...editingLocation, phone: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-location-email" className="text-right">
                  Email
                </Label>
                <Input
                  id="edit-location-email"
                  type="email"
                  value={editingLocation.email || ''}
                  onChange={(e) => setEditingLocation({...editingLocation, email: e.target.value})}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-location-active" className="text-right">
                  Active
                </Label>
                <div className="col-span-3">
                  <Switch
                    id="edit-location-active"
                    checked={editingLocation.isActive}
                    onCheckedChange={(checked) => setEditingLocation({...editingLocation, isActive: checked})}
                  />
                </div>
              </div>
              <Button onClick={handleUpdateLocation}>Update Location</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}