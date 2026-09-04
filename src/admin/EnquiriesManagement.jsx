import React, { useEffect, useState } from 'react';
import { enquiriesAPI } from './api';
import { Button } from '../components/ui/button';
import { Inbox, Mail, MailOpen, RefreshCw, Send } from 'lucide-react';
import { toast } from 'react-hot-toast';

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'submitted', label: 'New' },
  { value: 'in_review', label: 'In review' },
  { value: 'replied', label: 'Replied' },
  { value: 'closed', label: 'Closed' },
];

const STATUS_BADGE = {
  submitted: 'bg-accent/15 text-primary',
  in_review: 'bg-blue-100 text-blue-800',
  replied: 'bg-emerald-100 text-emerald-800',
  closed: 'bg-muted text-muted-foreground',
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

export function EnquiriesManagement() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [refreshingTicket, setRefreshingTicket] = useState(false);

  const fetchEnquiries = async () => {
    try {
      setLoading(true);
      const response = await enquiriesAPI.getAll({ status: statusFilter, page, limit: 20 });
      const items = response?.data?.items || [];
      setEnquiries(items);
      setTotalPages(response?.data?.pagination?.pages || 1);
      if (selected) {
        setSelected(items.find((item) => item.id === selected.id) || null);
      }
    } catch (error) {
      toast.error(error.message || 'Failed to load enquiries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
  }, [statusFilter, page]);

  const openEnquiry = async (enquiry) => {
    let fullEnquiry = enquiry;
    try {
      const response = await enquiriesAPI.get(enquiry.id);
      fullEnquiry = response?.data || enquiry;
    } catch (error) {
      toast.error(error.message || 'Failed to load conversation');
    }
    setSelected(fullEnquiry);
    setReplyText('');
    if (fullEnquiry.status === 'submitted') {
      try {
        await enquiriesAPI.updateStatus(fullEnquiry.id, 'in_review');
        setSelected({ ...fullEnquiry, status: 'in_review' });
        setEnquiries((items) => items.map((item) => (item.id === fullEnquiry.id ? { ...item, status: 'in_review' } : item)));
      } catch {
        // Non-blocking status update
      }
    }
  };

  const handleRefreshSelected = async () => {
    if (!selected) return;
    try {
      setRefreshingTicket(true);
      await enquiriesAPI.syncMailbox();
      const response = await enquiriesAPI.get(selected.id);
      const updated = response?.data || selected;
      setSelected(updated);
      setEnquiries((items) => items.map((item) => (
        item.id === updated.id
          ? { ...item, status: updated.status, updated_at: updated.updated_at }
          : item
      )));
      toast.success('Ticket conversation refreshed');
    } catch (error) {
      toast.error(error.message || 'Failed to refresh ticket');
    } finally {
      setRefreshingTicket(false);
    }
  };

  const handleStatusChange = async (status) => {
    if (!selected) return;
    try {
      const response = await enquiriesAPI.updateStatus(selected.id, status);
      const updated = response?.data || { ...selected, status };
      setSelected(updated);
      setEnquiries((items) => items.map((item) => (item.id === updated.id ? updated : item)));
      toast.success('Status updated');
    } catch (error) {
      toast.error(error.message || 'Failed to update status');
    }
  };

  const handleSendReply = async () => {
    if (!selected || !replyText.trim()) {
      toast.error('Write a reply before sending');
      return;
    }
    try {
      setSendingReply(true);
      const response = await enquiriesAPI.reply(selected.id, replyText.trim());
      const updated = response?.data || selected;
      setSelected(updated);
      setEnquiries((items) => items.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(`Reply emailed to ${selected.email}`);
    } catch (error) {
      toast.error(error.message || 'Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => { setStatusFilter(option.value); setPage(1); }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${statusFilter === option.value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-primary'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <Button variant="outline" onClick={fetchEnquiries} className="border-border text-primary hover:bg-muted">
          <RefreshCw size={16} className="mr-2" /> Refresh
        </Button>
      </div>

      {loading ? (
        <div className="rounded-lg border border-border bg-card p-12 text-center text-muted-foreground">Loading enquiries…</div>
      ) : enquiries.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-3 text-sm text-muted-foreground">No enquiries yet. New website enquiries will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="space-y-2 lg:col-span-2">
            {enquiries.map((enquiry) => (
              <button
                key={enquiry.id}
                onClick={() => openEnquiry(enquiry)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${selected?.id === enquiry.id ? 'border-accent bg-accent/5' : 'border-border bg-card hover:border-accent/50'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {enquiry.status === 'submitted'
                      ? <Mail size={15} className="shrink-0 text-accent" />
                      : <MailOpen size={15} className="shrink-0 text-muted-foreground" />}
                    <span className="truncate text-sm font-semibold text-primary">{enquiry.name}</span>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[enquiry.status] || STATUS_BADGE.closed}`}>
                    {enquiry.status}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">{enquiry.product || enquiry.message || enquiry.email}</p>
                <p className="mt-1 text-[11px] text-muted-foreground/70">{formatDate(enquiry.submitted_at)}</p>
              </button>
            ))}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-sm">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="border-border text-primary">Previous</Button>
                <span className="text-muted-foreground">{page} / {totalPages}</span>
                <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="border-border text-primary">Next</Button>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-card lg:col-span-3">
            {!selected ? (
              <div className="flex h-full min-h-[300px] items-center justify-center p-8 text-center text-sm text-muted-foreground">
                Select an enquiry to view details and reply.
              </div>
            ) : (
              <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-primary">{selected.name}</h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {selected.source === 'request-quote' ? 'Request a Quote' : 'Contact form'} · {formatDate(selected.submitted_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      onClick={handleRefreshSelected}
                      disabled={refreshingTicket}
                      className="border-border px-2.5 text-primary hover:bg-muted"
                      title="Refresh this ticket and check for new email replies"
                    >
                      <RefreshCw size={15} className={refreshingTicket ? 'animate-spin' : ''} />
                      <span className="sr-only">Refresh ticket</span>
                    </Button>
                    <select
                      value={selected.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary outline-none focus:border-accent"
                    >
                      {STATUS_OPTIONS.filter((option) => option.value).map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Detail label="Email" value={selected.email} />
                  <Detail label="Phone" value={selected.phone} />
                  <Detail label="Organization" value={selected.organization} />
                  <Detail label="Product" value={selected.product} />
                  <Detail label="Quantity" value={selected.quantity} />
                </dl>

                {selected.cart_items?.length > 0 && (
                  <div className="mt-4 rounded-md border border-accent/30 bg-accent/5 p-4">
                    <p className="label-caps text-primary">Products requested for quote</p>
                    <div className="mt-3 space-y-2">
                      {selected.cart_items.map((item) => (
                        <div key={`${item.product_id}-${item.name}`} className="flex items-center gap-3">
                          {item.image ? <img src={item.image} alt="" className="h-12 w-12 rounded object-cover" /> : <div className="h-12 w-12 rounded bg-muted" />}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-primary">{item.name}</p>
                            <p className="text-xs text-muted-foreground">Quantity: {item.quantity} · ₹{(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString('en-IN')}</p>
                          </div>
                        </div>
                      ))}
                      <div className="flex justify-end border-t border-accent/20 pt-3 text-sm font-bold text-primary">
                        Estimated subtotal: ₹{selected.cart_items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-4 space-y-3">
                  <p className="label-caps text-muted-foreground">Conversation</p>
                  {(selected.messages || []).map((message) => (
                    <div key={message.id} className={`rounded-md border p-4 ${message.sender_type === 'admin' ? 'border-emerald-200 bg-emerald-50' : 'border-border bg-muted/40'}`}>
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-primary">{message.sender_name || (message.sender_type === 'admin' ? 'Support team' : selected.name)}</span>
                        <span className="text-muted-foreground">{formatDate(message.created_at)}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{message.body}</p>
                    </div>
                  ))}
                  {(!selected.messages || selected.messages.length === 0) && selected.message && (
                    <div className="rounded-md border border-border bg-muted/40 p-4">
                      <p className="text-xs font-semibold text-primary">{selected.name}</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{selected.message}</p>
                    </div>
                  )}
                </div>

                <div className="mt-5">
                  <p className="label-caps text-muted-foreground">Reply to customer (sent by email)</p>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    rows={5}
                    placeholder="Write your reply — it will be emailed to the customer with our branding."
                    className="mt-2 w-full resize-y rounded-md border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                  />
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">Sent to {selected.email}</p>
                    <Button onClick={handleSendReply} disabled={sendingReply} className="bg-primary text-primary-foreground hover:bg-primary/90">
                      <Send size={15} className="mr-2" />
                      {sendingReply ? 'Sending…' : 'Send reply'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <dt className="label-caps text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-foreground">{value || '—'}</dd>
    </div>
  );
}
