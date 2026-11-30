'use client';

import { useState } from 'react';
import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, ButtonLink, Card, ConfirmDialog, EmptyState, PageHeader, PageLoader, Table, TBody, TD, TH, THead, TR } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDate, rupees } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { useFetch } from '@/lib/useFetch';
import type { Medicine } from '@/lib/types';

export default function StockList() {
  const { data, loading, error, reload } = useFetch<Medicine[]>('/medicines/');
  const toast = useToast();
  const [target, setTarget] = useState<Medicine | null>(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await api(`/medicines/${target.id}/`, { method: 'DELETE' });
      toast.success('Medicine deleted.');
      setTarget(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const low = data?.filter((m) => m.is_low_stock).length ?? 0;

  return (
    <>
      <PageHeader title="Stock List" subtitle="Current medicine inventory." icon={<Package className="h-6 w-6" />}
        actions={<ButtonLink href="/pharmacy/stock/new"><Plus className="h-4 w-4" /> Add Medicine</ButtonLink>} />
      {low > 0 && <Alert kind="warning" className="mb-5">{low} medicine{low > 1 ? 's are' : ' is'} running low on stock.</Alert>}
      {loading ? <PageLoader /> : error ? <Alert kind="error">{error.message}</Alert> : (
        <Card>
          {!data?.length ? <EmptyState icon={<Package className="h-6 w-6" />} title="No medicines in stock." action={<ButtonLink href="/pharmacy/stock/new">Add the first medicine</ButtonLink>} /> : (
            <Table>
              <THead><tr><TH>Name</TH><TH>Description</TH><TH>Quantity</TH><TH>Price</TH><TH>Expiry</TH><TH>Action</TH></tr></THead>
              <TBody>
                {data.map((m) => (
                  <TR key={m.id}>
                    <TD className="font-semibold text-slate-900">{m.name}</TD>
                    <TD className="max-w-xs">{m.description}</TD>
                    <TD><span className="mr-2 font-semibold">{m.quantity}</span>{m.is_low_stock && <Badge tone="red">Low stock</Badge>}</TD>
                    <TD>{rupees(m.price)}</TD>
                    <TD className="whitespace-nowrap">{formatDate(m.expiry_date)}</TD>
                    <TD>
                      <div className="flex gap-2">
                        <ButtonLink href={`/pharmacy/stock/${m.id}/edit`} size="sm" variant="secondary"><Pencil className="h-3.5 w-3.5" /> Edit</ButtonLink>
                        <Button size="sm" variant="danger" onClick={() => setTarget(m)}><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      )}
      <ConfirmDialog open={!!target} danger loading={busy} title="Delete medicine?" confirmLabel="Delete" message={<>Remove <strong>{target?.name}</strong> from the inventory?</>} onConfirm={remove} onCancel={() => setTarget(null)} />
    </>
  );
}
