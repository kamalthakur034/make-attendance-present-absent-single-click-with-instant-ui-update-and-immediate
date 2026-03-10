import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useI18n } from '../../hooks/useI18n';
import { useMarkAttendance } from '../../hooks/useQueries';
import type { StudentView, AttendanceRecord } from '../../backend';
import { Check, X, Loader2, MessageSquare } from 'lucide-react';
import WhatsAppShareButton from './WhatsAppShareButton';
import BulkWhatsAppDialog from '../whatsapp/BulkWhatsAppDialog';
import { timeToDate } from '../../utils/dates';

interface AttendanceRosterProps {
  students: StudentView[];
  attendanceRecords: AttendanceRecord[];
  date: bigint;
  className: string;
  section: string;
}

export default function AttendanceRoster({
  students,
  attendanceRecords,
  date,
  className,
  section,
}: AttendanceRosterProps) {
  const { t } = useI18n();
  const { mutate: markAttendance, isPending } = useMarkAttendance();
  const [savingStates, setSavingStates] = useState<Record<string, boolean>>({});
  const [showBulkWhatsApp, setShowBulkWhatsApp] = useState(false);

  const getAttendanceStatus = (rollNumber: bigint): boolean | null => {
    const record = attendanceRecords.find((r) => r.studentRollNumber === rollNumber);
    return record ? record.present : null;
  };

  const handleMarkAttendance = (student: StudentView, present: boolean) => {
    const key = student.rollNumber.toString();
    
    // Set in-flight state for this student
    setSavingStates((prev) => ({ ...prev, [key]: true }));

    markAttendance(
      {
        date,
        className,
        section,
        studentRollNumber: student.rollNumber,
        present,
      },
      {
        onSettled: () => {
          // Clear in-flight state after save completes (success or error)
          setSavingStates((prev) => ({ ...prev, [key]: false }));
        },
      }
    );
  };

  // Convert bigint date to Date for child components
  const dateAsDate = timeToDate(date);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{t('markAttendance')}</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBulkWhatsApp(true)}
              className="gap-2"
            >
              <MessageSquare className="h-4 w-4" />
              {t('bulkWhatsApp')}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {students.map((student) => {
              const status = getAttendanceStatus(student.rollNumber);
              const isSaving = savingStates[student.rollNumber.toString()] || false;
              const isDisabled = isSaving;

              return (
                <div
                  key={`${student.className}-${student.section}-${student.rollNumber}`}
                  className="flex items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:bg-accent/50"
                >
                  <div className="flex-1">
                    <p className="font-medium text-base">
                      {student.studentName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t('rollNumber')}: {student.rollNumber.toString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isSaving && (
                      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    )}
                    
                    <Button
                      size="lg"
                      variant={status === true ? 'default' : 'outline'}
                      onClick={() => handleMarkAttendance(student, true)}
                      disabled={isDisabled}
                      className="h-12 min-w-[100px] gap-2 text-base"
                    >
                      <Check className="h-5 w-5" />
                      {t('present')}
                    </Button>

                    <Button
                      size="lg"
                      variant={status === false ? 'destructive' : 'outline'}
                      onClick={() => handleMarkAttendance(student, false)}
                      disabled={isDisabled}
                      className="h-12 min-w-[100px] gap-2 text-base"
                    >
                      <X className="h-5 w-5" />
                      {t('absent')}
                    </Button>

                    {status !== null && (
                      <WhatsAppShareButton
                        student={student}
                        date={dateAsDate}
                        present={status}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {showBulkWhatsApp && (
        <BulkWhatsAppDialog
          open={showBulkWhatsApp}
          onClose={() => setShowBulkWhatsApp(false)}
          students={students}
          date={dateAsDate}
          attendanceRecords={attendanceRecords}
        />
      )}
    </>
  );
}
