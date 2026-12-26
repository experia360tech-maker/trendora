import { dialog } from './dialog';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { api, rowsOf } from './api';
import { marketplace as m } from './services/marketplace';
import { syncCart, setCart, adaptProduct, marketplaceProducts, type AppDispatch, type RootState } from './store';

type Row = any;
type Act = [string, (r: Row) => any];
type View = { load: (page: number) => Promise<any>; acts?: Act[]; head?: Act[] };
const ask = async (label: string, value = '', options?: string[], type?: string) => (await dialog(label, [{ name: 'v', label, value, options, type }])).v.trim();
const sure = () => dialog('Are you sure?');
const edit = async (r: Row, keys: string[]) => Object.fromEntries(Object.entries(await dialog('Edit', keys.map(k => ({ name: k, label: k.replace(/_/g, ' '), value: r[k] ?? '' })))).filter(([, v]) => v !== ''));
const show = async (p: Promise<any>) => { const r = await p; await dialog('Details', [], r?.data ?? r); };
const openFile = async (p: Promise<Blob>, name = '') => { const url = URL.createObjectURL(await p); const a = document.createElement('a'); a.href = url; if (name) a.download = name; else a.target = '_blank'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
const pick = () => new Promise<File[]>(done => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = 'image/jpeg,image/png,image/webp'; i.onchange = () => done([...(i.files || [])]); i.click(); });

function List({ load, acts = [], head = [] }: View) {
  const [res, setRes] = useState<any>(null), [page, setPage] = useState(1), [tick, setTick] = useState(0), [error, setError] = useState('');
  useEffect(() => { let on = true; setError(''); load(page).then(r => on && setRes(r)).catch(e => on && setError(e.message)); return () => { on = false; }; }, [page, tick]);
  const run = async (fn: Act[1], r: Row) => { try { await fn(r); setTick(t => t + 1); } catch (e: any) { if (e) toast.error(Object.values(e.fields || {}).flat().join(' ') || e.message); } };
  const data = res?.data ?? res, rows: Row[] | null = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : null;
  const last = res?.meta?.last_page ?? res?.last_page ?? 1;
  const button = ([label, fn]: Act, r: Row) => <button key={label} className="btn btn-outline" onClick={() => run(fn, r)}>{label}</button>;
  return <section className="table-panel">
    <div>{head.map(a => button(a, null))}</div>
    {error && <p className="form-error">{error}</p>}
    {!res && !error && <p className="workspace-loading">Loading…</p>}
    {rows ? rows.length > 0 && <div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Status</th><th>Details</th>{acts.length > 0 && <th>Actions</th>}</tr></thead><tbody>
      {rows.map((r, i) => <tr key={r.id ?? i}>
        <td><b>{r.name || r.order_number || r.code || r.business_name || r.title || r.product?.name || r.product_name || r.email || r.first_name || `#${r.id ?? i + 1}`}</b></td>
        <td>{r.status || r.payment_status || (r.is_active === false ? 'inactive' : '—')}</td>
        <td>{[r.price && `₹${r.price}`, r.total && `₹${r.total}`, r.stock != null && `stock ${r.stock}`, r.quantity && `qty ${r.quantity}`, r.rating && `${r.rating}★`, r.comment, r.reason].filter(Boolean).join(' · ')}</td>
        {acts.length > 0 && <td><div className="row-actions">{acts.map(x => button(x, r))}</div></td>}
      </tr>)}</tbody></table></div>
      : data && <table className="data-table"><tbody>{Object.entries(data).map(([k, x]) => <tr key={k}><th>{k.replace(/_/g, ' ')}</th><td>{typeof x === 'object' ? JSON.stringify(x, null, 1) : String(x)}</td></tr>)}</tbody></table>}
    {rows?.length === 0 && <p className="workspace-loading">Nothing here yet.</p>}
    {last > 1 && <div><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button> {page} / {last} <button disabled={page >= last} onClick={() => setPage(page + 1)}>Next</button></div>}
  </section>;
}

export function Tabs({ views }: { views: Record<string, View> }) {
  const names = Object.keys(views), [tab, setTab] = useState(names[0]);
  return <>{names.length > 1 && <div className="dash-tabs">{names.map(n => <button key={n} className={tab === n ? 'active' : ''} onClick={() => setTab(n)}>{n}</button>)}</div>}<List key={tab} {...views[tab]} /></>;
}

const a = m.admin, v = m.vendor;
const view = (res: any): Act => ['View', r => show(res.one(r.id))];
const del = (res: any): Act => ['Delete', async r => { await sure(); return res.remove(r.id); }];
const change = (res: any, keys: string[]): Act => ['Edit', async r => res.update(r.id, await edit(r, keys))];
const list = (res: any) => (page: number) => res.list({ page });

export const adminViews: Record<string, View> = {
  Products: { load: list(a.products), acts: [view(a.products), ['Approve', r => a.approveProduct(r.id)], ['Reject', async r => a.rejectProduct(r.id, await ask('Reason'))], change(a.products, ['name', 'description', 'price', 'stock']), del(a.products)] },
  Categories: { load: list(a.categories), acts: [view(a.categories), change(a.categories, ['name', 'description', 'sort_order']), ['Show/Hide', r => a.categories.update(r.id, { is_active: !r.is_active })], del(a.categories)] },
  Customers: { load: list(a.customers), acts: [view(a.customers), change(a.customers, ['first_name', 'last_name', 'phone']), ['Block', r => a.updateCustomerStatus(r.id, false)], ['Unblock', r => a.updateCustomerStatus(r.id, true)], del(a.customers)] },
  Orders: { load: list(a.orders), acts: [view(a.orders), ['Payment', async r => a.updatePayment(r.id, await ask('Payment status', 'paid', ['paid', 'pending', 'failed']))],
    ['Part status', async r => { const x = await dialog('Update shipment', [{ name: 'part', label: 'Vendor order ID (see View)', type: 'number' }, { name: 'status', label: 'Status', options: ['confirmed', 'shipped', 'delivered', 'cancelled'] }, { name: 'carrier', label: 'Carrier (if shipped)' }, { name: 'tracking_number', label: 'Tracking number (if shipped)' }, { name: 'reason', label: 'Reason (if cancelled)' }]); const { part, ...body } = x; return a.updateOrderVendorPart(r.id, Number(part), Object.fromEntries(Object.entries(body).filter(([, val]) => val))); }],
    ['Invoice', r => openFile(a.invoice(r.id))], change(a.orders, ['ship_name', 'ship_phone', 'notes']), del(a.orders)] },
  Coupons: { load: list(a.coupons), acts: [view(a.coupons), change(a.coupons, ['code', 'value', 'min_order_amount', 'expires_at']), del(a.coupons)] },
  Returns: { load: list(a.returns), acts: [['Approve', r => a.updateReturn(r.id, { status: 'approved' })], ['Reject', r => a.updateReturn(r.id, { status: 'rejected' })], ['Refunded', async r => a.updateReturn(r.id, { status: 'refunded', ...await dialog('Record refund', [{ name: 'reference', label: 'Receipt reference' }]), restock: (await ask('Restock the item?', 'no', ['no', 'yes'])) === 'yes' })]] },
  Reviews: { load: list(a.reviews), acts: [['Set status', async r => a.updateReviewStatus(r.id, await ask('Status', 'hidden', ['hidden', 'published']))], del(a.reviews)] },
  Vendors: { load: list(a.vendors), acts: [view(a.vendors), change(a.vendors, ['business_name', 'business_phone', 'city', 'state']), del(a.vendors)] },
};
export const reportViews: Record<string, View> = Object.fromEntries(['sales', 'products', 'vendors', 'customers', 'inventory', 'coupons'].map(n => [n, { load: (page: number) => a.reports(n, { page }), head: [['Download CSV', () => openFile(a.reportCsv(n), `${n}.csv`)]] as Act[] }]));
export const settingViews: Record<string, View> = { 'Latest arrivals': { load: () => api('/admin/settings/latest-arrivals'), head: [['Change days', async () => api('/admin/settings/latest-arrivals', { method: 'PUT', body: JSON.stringify({ duration_days: Number(await ask('Days (1-365)', '14', undefined, 'number')) }) })]] } };

export const vendorViews: Record<string, View> = {
  Products: { load: list(v.products), acts: [view(v.products), change(v.products, ['name', 'description', 'price', 'stock']), ['Upload images', async r => { const f = await pick(); if (f.length) await v.uploadImages(r.id, f); }], ['Primary image', async r => v.setPrimaryImage(r.id, Number(await ask('Image ID (see View)')))], ['Remove image', async r => v.removeImage(r.id, Number(await ask('Image ID (see View)')))], del(v.products)] },
  Orders: { load: page => v.orders({ page }), head: [['Counts', () => show(v.orderCounts())]], acts: [['Details', r => show(v.order(r.id))]] },
  Reviews: { load: page => v.reviews({ page }), acts: [['Reply', async r => v.replyToReview(r.id, { reply: await ask('Your reply') })], ['Remove reply', r => v.removeReviewReply(r.id)]] },
};

export function CustomerHub({ only }: { only?: string }) {
  const dispatch = useDispatch<AppDispatch>(), sync = async (p: Promise<any>) => { await p; await dispatch(syncCart()); };
  const product: Act = ['Open', r => window.location.assign(`${import.meta.env.BASE_URL}product/${r.slug || r.product?.slug}`)];
  const views: Record<string, View> = {
    Bag: { load: () => m.cart.get(), head: [['Empty bag', async () => { await sure(); return sync(m.cart.clear()); }]], acts: [['Quantity', async r => sync(m.cart.update(r.id, Number(await ask('Quantity', String(r.quantity), undefined, 'number'))))], ['Remove', r => sync(m.cart.remove(r.id))]] },
    Orders: { load: list(m.orders), acts: [view(m.orders), ['Cancel', async r => m.orders.cancel(r.id, await ask('Reason'))], ['Invoice', r => openFile(m.orders.invoice(r.id))]] },
    'To review': { load: () => m.reviews.eligible(), acts: [['Write review', async r => { const x = await dialog('Write a review', [{ name: 'rating', label: 'Rating', options: ['5', '4', '3', '2', '1'] }, { name: 'title', label: 'Title' }, { name: 'comment', label: 'Comment' }]); return m.reviews.create({ product_id: r.product_id ?? r.product?.id ?? r.id, ...x, rating: Number(x.rating) }); }]] },
    'My reviews': { load: () => m.reviews.mine(), acts: [['Edit', async r => m.reviews.update(r.id, await edit(r, ['rating', 'title', 'comment']))], del(m.reviews)] },
    Wishlist: { load: () => m.wishlist.list(), acts: [product] },
    'Recently viewed': { load: () => m.history.list(), head: [['Clear', () => m.history.clear()]], acts: [product, ['Remove', r => m.history.remove(r.id)]] },
    'For you': { load: () => m.products.recommendations(), acts: [product] },
    'New arrivals': { load: page => m.products.latest({ page }), acts: [product] },
    Refunds: { load: () => m.returns.list() },
    Email: { load: () => m.auth.me(), head: [['Resend verification', async () => { await m.auth.resendVerification(); toast.success('Email sent'); }], ['Verify with link', async () => show(api((await ask('Paste the verification link')).split('/api/v1')[1] || '/auth/email/verify'))]] },
  };
  return <main className="dashboard wrap"><Tabs views={only ? { [only]: views[only] } : views} /></main>;
}

export function useCategories(_fallback: string[] = []) {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => { let active=true;api<any>('/categories',{auth:false}).then(r => { const rows=rowsOf<any>(r);if(active)setNames(rows.map((c:any)=>c?.name).filter((name:any):name is string=>typeof name==='string'&&!!name.trim())); }).catch(() => {if(active)setNames([])});return()=>{active=false}; }, []);
  return names;
}

export function useServerPrice<T extends { couponDiscount: number; shipping: number; total: number }>(local: T, code: string): T {
  const customer = useSelector((s: RootState) => s.auth.user?.role === 'customer'), [quote, setQuote] = useState<any>(null);
  useEffect(() => {
    setQuote(null); if (!customer || !code) return;
    let on = true; const t = setTimeout(() => api<any>(`/checkout?coupon_code=${encodeURIComponent(code)}`).then(r => on && setQuote(r?.data ?? r)).catch(() => {}), 600);
    return () => { on = false; clearTimeout(t); };
  }, [customer, code, local.total]);
  if (!quote) return local;
  const q = quote.summary ?? quote;
  return { ...local, couponDiscount: Number(q.discount_total ?? 0), shipping: Number(q.shipping_total ?? q.shipping ?? local.shipping), total: Number(q.total ?? q.grand_total ?? local.total) };
}

export function LineOptions({ row, p }: { row: any; p: any }) {
  const dispatch = useDispatch<AppDispatch>(), [full, setFull] = useState<any>(null), [busy, setBusy] = useState(false);
  const rows = useSelector((s: RootState) => s.cart.items), customer = useSelector((s: RootState) => s.auth.user?.role === 'customer');
  useEffect(() => { api<any>(`/products/${encodeURIComponent(p.slug)}`,{auth:false}).then(r => setFull(adaptProduct(r?.data ?? r))).catch(() => {}); }, [p.slug]);
  const options: any[] = full?.variantOptions || [], current = options.find(o => o.id === row.productId);
  if (!current) return <span>{[row.color, row.size].filter(Boolean).join(' · ')}</span>;
  const swap = async (key: 'size' | 'color', value: string) => {
    const next = options.find(o => o[key] === value && o[key === 'size' ? 'color' : 'size'] === current[key === 'size' ? 'color' : 'size']) || options.find(o => o[key] === value);
    if (!next || next.id === row.productId) return;
    setBusy(true);
    try {
      if (!marketplaceProducts.some(x => x.id === next.id)) marketplaceProducts.push({ ...p, id: next.id, color: next.color, sizes: [next.size], stock: next.stock });
      if (customer) {
        const items = (await m.cart.get() as any)?.data?.items || [], old = items.find((i: any) => Number(i.product_id ?? i.product?.id) === row.productId);
        await m.cart.add(next.id, row.qty);
        if (old) await m.cart.remove(old.id);
        await dispatch(syncCart()).unwrap();
      } else dispatch(setCart(rows.map(x => x.productId === row.productId ? { productId: next.id, qty: x.qty, size: next.size, color: next.color } : x)));
    } catch (e: any) { toast.error(e.message || 'Could not change this item'); } finally { setBusy(false); }
  };
  return <>{(['color', 'size'] as const).map(key => <label key={key}>{key === 'color' ? 'Colour' : 'Size'} <select disabled={busy} value={current[key]} onChange={e => swap(key, e.target.value)}>{[...new Set(options.map(o => o[key]))].map(x => <option key={x}>{x}</option>)}</select></label>)}</>;
}
