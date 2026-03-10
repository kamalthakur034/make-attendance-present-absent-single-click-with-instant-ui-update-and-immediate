import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info } from 'lucide-react';

export default function DraftPermanenceNotice() {
  return (
    <Alert className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
      <Info className="h-5 w-5 text-amber-600 dark:text-amber-500" />
      <AlertTitle className="text-amber-900 dark:text-amber-100">
        Data Persistence
      </AlertTitle>
      <AlertDescription className="text-amber-800 dark:text-amber-200">
        Your data (students, attendance, templates) persists across app upgrades. However, if the
        entire draft environment is deleted, data cannot be recovered without a separate backup.
        For production use, consider exporting important data regularly or deploying to a permanent
        environment.
      </AlertDescription>
    </Alert>
  );
}
