import { useState, useMemo, useEffect } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { useListBulkMessageTemplates } from '../../hooks/useQueries';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MessageSquare, Users, AlertCircle, Info, ChevronRight, ChevronLeft, Check, Settings } from 'lucide-react';
import { isValidMobileForWhatsApp } from '../../utils/validation';
import { buildBulkWhatsAppUrl } from '../../utils/whatsapp';
import { substituteTemplatePlaceholders } from '../../utils/whatsappTemplates';
import type { StudentView, AttendanceRecord, WhatsAppBulkMessageTemplate } from '../../backend';
import BulkWhatsAppTemplateManager from './BulkWhatsAppTemplateManager';

interface BulkWhatsAppDialogProps {
  open: boolean;
  onClose: () => void;
  students: StudentView[];
  attendanceRecords?: AttendanceRecord[];
  date?: Date;
}

// Generate stable composite key for student identity
function getStudentKey(student: StudentView): string {
  return `${student.className}-${student.section}-${student.rollNumber}`;
}

export default function BulkWhatsAppDialog({
  open,
  onClose,
  students,
  attendanceRecords,
  date,
}: BulkWhatsAppDialogProps) {
  const { t } = useI18n();
  const { data: templates } = useListBulkMessageTemplates();

  const [mode, setMode] = useState<'common' | 'sequential'>('common');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [showTemplateManager, setShowTemplateManager] = useState(false);
  const [sequenceIndex, setSequenceIndex] = useState(0);

  // Filter students with valid mobile numbers using stable keys
  const { validStudents, invalidStudents } = useMemo(() => {
    const valid: StudentView[] = [];
    const invalid: StudentView[] = [];

    students.forEach((student) => {
      if (isValidMobileForWhatsApp(student.parentMobile)) {
        valid.push(student);
      } else {
        invalid.push(student);
      }
    });

    return { validStudents: valid, invalidStudents: invalid };
  }, [students]);

  // Get selected template
  const selectedTemplate = useMemo(() => {
    if (!selectedTemplateId || !templates) return null;
    return templates.find((t) => t.id.toString() === selectedTemplateId) || null;
  }, [selectedTemplateId, templates]);

  // Auto-select first template when dialog opens and templates are available
  useEffect(() => {
    if (open && templates && templates.length > 0 && !selectedTemplateId) {
      setSelectedTemplateId(templates[0].id.toString());
    }
  }, [open, templates, selectedTemplateId]);

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setSequenceIndex(0);
      setMode('common');
      setShowTemplateManager(false);
    }
  }, [open]);

  const handleSendCommon = () => {
    if (!selectedTemplate) return;

    validStudents.forEach((student) => {
      const message = selectedTemplate.commonMessage;
      const url = buildBulkWhatsAppUrl(student.parentMobile, message);
      window.open(url, '_blank');
    });
  };

  const handleStartSequence = () => {
    setSequenceIndex(0);
    if (validStudents.length > 0) {
      openWhatsAppForStudent(0);
    }
  };

  const openWhatsAppForStudent = (index: number) => {
    if (!selectedTemplate || index < 0 || index >= validStudents.length) return;

    const student = validStudents[index];
    const attendanceRecord = attendanceRecords?.find(
      (r) =>
        r.className === student.className &&
        r.section === student.section &&
        r.studentRollNumber === student.rollNumber
    );

    const message = substituteTemplatePlaceholders(selectedTemplate.studentMessageTemplate, {
      student,
      date,
      status: attendanceRecord ? (attendanceRecord.present ? 'present' : 'absent') : undefined,
    });

    const url = buildBulkWhatsAppUrl(student.parentMobile, message);
    window.open(url, '_blank');
  };

  const handleNext = () => {
    const nextIndex = sequenceIndex + 1;
    if (nextIndex < validStudents.length) {
      setSequenceIndex(nextIndex);
      openWhatsAppForStudent(nextIndex);
    }
  };

  const handlePrevious = () => {
    const prevIndex = sequenceIndex - 1;
    if (prevIndex >= 0) {
      setSequenceIndex(prevIndex);
      openWhatsAppForStudent(prevIndex);
    }
  };

  const handleComplete = () => {
    setSequenceIndex(0);
    onClose();
  };

  // Render template manager only when explicitly opened
  if (showTemplateManager) {
    return (
      <BulkWhatsAppTemplateManager
        open={open}
        onClose={() => setShowTemplateManager(false)}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('bulkWhatsAppTitle')}</DialogTitle>
          <DialogDescription>
            {t('studentsSelected')}: {students.length} | {t('validNumbers')}: {validStudents.length} |{' '}
            {t('invalidNumbers')}: {invalidStudents.length}
          </DialogDescription>
        </DialogHeader>

        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>{t('dataPersistenceNote')}:</strong> {t('dataPersistenceDesc')}
          </AlertDescription>
        </Alert>

        {invalidStudents.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>
                {t('skippedStudents')} ({invalidStudents.length}):
              </strong>
              <div className="mt-2 max-h-32 overflow-y-auto text-sm">
                {invalidStudents.map((s) => {
                  const key = getStudentKey(s);
                  return (
                    <div key={key}>
                      • {s.studentName} (Roll: {s.rollNumber.toString()}) - {t('missingMobile')}
                    </div>
                  );
                })}
              </div>
            </AlertDescription>
          </Alert>
        )}

        <Tabs value={mode} onValueChange={(v) => setMode(v as 'common' | 'sequential')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="common">
              <Users className="mr-2 h-4 w-4" />
              {t('commonMessage')}
            </TabsTrigger>
            <TabsTrigger value="sequential">
              <MessageSquare className="mr-2 h-4 w-4" />
              {t('sequentialMessage')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="common" className="space-y-4">
            <Card>
              <CardContent className="pt-6">
                <p className="mb-4 text-sm text-muted-foreground">{t('commonMessageDesc')}</p>

                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">{t('selectTemplate')}</label>
                    <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
                      <SelectTrigger>
                        <SelectValue placeholder={t('selectTemplate')} />
                      </SelectTrigger>
                      <SelectContent>
                        {templates && templates.length > 0 ? (
                          templates.map((template) => (
                            <SelectItem key={template.id.toString()} value={template.id.toString()}>
                              {template.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="none" disabled>
                            {t('noTemplatesAvailable')}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedTemplate && (
                    <div className="rounded-md border bg-muted/50 p-4">
                      <p className="mb-2 text-sm font-medium">{t('messagePreview')}:</p>
                      <p className="whitespace-pre-wrap text-sm">{selectedTemplate.commonMessage}</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button onClick={() => setShowTemplateManager(true)} variant="outline" className="flex-1">
                      <Settings className="mr-2 h-4 w-4" />
                      {t('manageTemplates')}
                    </Button>
                    <Button
                      onClick={handleSendCommon}
                      disabled={!selectedTemplate || validStudents.length === 0}
                      className="flex-1"
                    >
                      <MessageSquare className="mr-2 h-4 w-4" />
                      {t('sendToAll')} ({validStudents.length})
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sequential" className="space-y-4">
            <Card>
              <CardContent className="pt-6">
                <p className="mb-4 text-sm text-muted-foreground">{t('sequentialMessageDesc')}</p>

                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium">{t('selectTemplate')}</label>
                    <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
                      <SelectTrigger>
                        <SelectValue placeholder={t('selectTemplate')} />
                      </SelectTrigger>
                      <SelectContent>
                        {templates && templates.length > 0 ? (
                          templates.map((template) => (
                            <SelectItem key={template.id.toString()} value={template.id.toString()}>
                              {template.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="none" disabled>
                            {t('noTemplatesAvailable')}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedTemplate && validStudents.length > 0 && sequenceIndex < validStudents.length && (
                    <div className="rounded-md border bg-muted/50 p-4">
                      <p className="mb-2 text-sm font-medium">
                        {t('messagePreview')} ({sequenceIndex + 1}/{validStudents.length}):
                      </p>
                      <p className="mb-2 text-sm font-semibold">{validStudents[sequenceIndex].studentName}</p>
                      <p className="whitespace-pre-wrap text-sm">
                        {substituteTemplatePlaceholders(selectedTemplate.studentMessageTemplate, {
                          student: validStudents[sequenceIndex],
                          date,
                          status: attendanceRecords?.find(
                            (r) =>
                              r.className === validStudents[sequenceIndex].className &&
                              r.section === validStudents[sequenceIndex].section &&
                              r.studentRollNumber === validStudents[sequenceIndex].rollNumber
                          )
                            ? attendanceRecords.find(
                                (r) =>
                                  r.className === validStudents[sequenceIndex].className &&
                                  r.section === validStudents[sequenceIndex].section &&
                                  r.studentRollNumber === validStudents[sequenceIndex].rollNumber
                              )?.present
                              ? 'present'
                              : 'absent'
                            : undefined,
                        })}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button onClick={() => setShowTemplateManager(true)} variant="outline" className="flex-1">
                      <Settings className="mr-2 h-4 w-4" />
                      {t('manageTemplates')}
                    </Button>
                  </div>

                  {sequenceIndex === 0 ? (
                    <Button
                      onClick={handleStartSequence}
                      disabled={!selectedTemplate || validStudents.length === 0}
                      className="w-full"
                    >
                      <MessageSquare className="mr-2 h-4 w-4" />
                      {t('startSequence')}
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>{t('progress')}</span>
                        <span>
                          {sequenceIndex + 1} / {validStudents.length}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={handlePrevious} disabled={sequenceIndex === 0} variant="outline">
                          <ChevronLeft className="mr-2 h-4 w-4" />
                          {t('previous')}
                        </Button>
                        {sequenceIndex < validStudents.length - 1 ? (
                          <Button onClick={handleNext} className="flex-1">
                            {t('next')}
                            <ChevronRight className="ml-2 h-4 w-4" />
                          </Button>
                        ) : (
                          <Button onClick={handleComplete} className="flex-1">
                            <Check className="mr-2 h-4 w-4" />
                            {t('complete')}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
