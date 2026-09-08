import React from 'react';
import { FileText, Upload } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { settingsAPI } from './api';
import { Button } from '../components/ui/button';

export function BrochureManagement() {
  const [file, setFile] = React.useState(null);
  const [currentUrl, setCurrentUrl] = React.useState('');
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    settingsAPI.getPublic()
      .then((response) => setCurrentUrl(response?.data?.brochure_url || ''))
      .catch(() => setCurrentUrl(''));
  }, []);

  const upload = async (event) => {
    event.preventDefault();
    if (!file) {
      toast.error('Select a PDF brochure first');
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const response = await settingsAPI.uploadBrochure(file, setProgress);
      setCurrentUrl(response?.data?.url || '');
      setFile(null);
      event.target.reset();
      toast.success('Brochure uploaded');
    } catch (error) {
      toast.error(error.message || 'Unable to upload brochure');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="label-caps text-accent">Public content</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-primary">Company brochure</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Upload one PDF brochure. It is stored in Cloudinary raw storage and linked from the public website.
        </p>
      </div>

      <form onSubmit={upload} className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <label className="block text-sm font-medium text-foreground">
          PDF file
          <input
            className="mt-2 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
          />
          <span className="mt-1 block text-xs text-muted-foreground">PDF only, maximum 10 MB.</span>
        </label>
        <Button type="submit" disabled={uploading} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Upload size={16} className="mr-2" />
          {uploading ? 'Uploading...' : 'Upload brochure'}
        </Button>
        {uploading && <UploadProgress value={progress} />}
        {currentUrl && (
          <div className="flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground"><FileText size={16} className="shrink-0 text-accent" /> Current brochure</span>
            <a href={currentUrl} target="_blank" rel="noreferrer" className="shrink-0 font-semibold text-accent hover:underline">Download PDF</a>
          </div>
        )}
      </form>
    </div>
  );
}

function UploadProgress({ value }) {
  return (
    <div className="rounded-md border border-accent/30 bg-accent/10 p-3">
      <div className="flex justify-between text-xs font-semibold text-primary"><span>Uploading brochure</span><span>{value}%</span></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${value}%` }} /></div>
    </div>
  );
}
