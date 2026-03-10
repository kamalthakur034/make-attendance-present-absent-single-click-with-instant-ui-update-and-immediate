import { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
import { useI18n } from '../hooks/useI18n';
import { useListStudents, useListClasses, useDeleteStudent } from '../hooks/useQueries';
import { Plus, Loader2, Search, Edit, Upload, MessageSquare, Trash2, TrendingUp, AlertTriangle } from 'lucide-react';
import StudentForm from '../components/students/StudentForm';
import StudentImportDialog from '../components/students/StudentImportDialog';
import BulkWhatsAppDialog from '../components/whatsapp/BulkWhatsAppDialog';
import ClassPromoteDialog from '../components/students/ClassPromoteDialog';
import type { StudentView } from '../backend';

// Runtime type guard for student data validation
function isValidStudent(student: any): student is StudentView {
  if (!student || typeof student !== 'object') return false;
  
  return (
    typeof student.studentName === 'string' &&
    student.studentName.trim().length > 0 &&
    typeof student.className === 'string' &&
    student.className.trim().length > 0 &&
    typeof student.section === 'string' &&
    student.section.trim().length > 0 &&
    typeof student.parentMobile === 'string' &&
    (typeof student.rollNumber === 'bigint' || typeof student.rollNumber === 'number')
  );
}

// Generate stable composite key for student identity
function getStudentKey(student: StudentView): string {
  return `${student.className}-${student.section}-${student.rollNumber}`;
}

export default function StudentsPage() {
  const { t } = useI18n();
  const { data: rawStudents, isLoading } = useListStudents();
  const { data: classes } = useListClasses();
  const { mutate: deleteStudent, isPending: isDeleting } = useDeleteStudent();

  // Local state for UI controls
  const [editingStudent, setEditingStudent] = useState<StudentView | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [showBulkWhatsApp, setShowBulkWhatsApp] = useState(false);
  const [showPromoteDialog, setShowPromoteDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClass, setFilterClass] = useState<string>('all');
  const [deleteConfirmStudent, setDeleteConfirmStudent] = useState<StudentView | null>(null);

  // Validate and sanitize student data
  const { validStudents, invalidCount } = useMemo(() => {
    if (!Array.isArray(rawStudents)) {
      return { validStudents: [], invalidCount: 0 };
    }

    const valid: StudentView[] = [];
    let invalid = 0;

    rawStudents.forEach((student) => {
      if (isValidStudent(student)) {
        valid.push(student);
      } else {
        invalid++;
        console.warn('[StudentsPage] Invalid student data skipped:', student);
      }
    });

    return { validStudents: valid, invalidCount: invalid };
  }, [rawStudents]);

  // Apply search and filter
  const filteredStudents = useMemo(() => {
    if (!validStudents || validStudents.length === 0) return [];

    return validStudents.filter((student) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        query === '' ||
        student.studentName.toLowerCase().includes(query) ||
        student.rollNumber.toString().includes(query);

      const matchesClass = filterClass === 'all' || student.className === filterClass;

      return matchesSearch && matchesClass;
    });
  }, [validStudents, searchQuery, filterClass]);

  // Delete confirmation handler
  const handleDeleteConfirm = () => {
    if (!deleteConfirmStudent) return;

    deleteStudent(
      {
        className: deleteConfirmStudent.className,
        section: deleteConfirmStudent.section,
        rollNumber: deleteConfirmStudent.rollNumber,
      },
      {
        onSuccess: () => {
          setDeleteConfirmStudent(null);
        },
      }
    );
  };

  // Build delete confirmation message
  const deleteConfirmMessage = deleteConfirmStudent
    ? t('deleteStudentConfirmMessage')
        .replace('{studentName}', deleteConfirmStudent.studentName)
        .replace('{className}', deleteConfirmStudent.className)
        .replace('{section}', deleteConfirmStudent.section)
    : '';

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('students')}</h1>
          <p className="text-muted-foreground">{t('studentsSubtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setShowPromoteDialog(true)} variant="outline" size="lg">
            <TrendingUp className="mr-2 h-5 w-5" />
            {t('promoteClass')}
          </Button>
          <Button
            onClick={() => setShowBulkWhatsApp(true)}
            variant="outline"
            size="lg"
            disabled={filteredStudents.length === 0}
          >
            <MessageSquare className="mr-2 h-5 w-5" />
            {t('bulkWhatsApp')}
          </Button>
          <Button onClick={() => setIsImporting(true)} variant="outline" size="lg">
            <Upload className="mr-2 h-5 w-5" />
            {t('importStudents')}
          </Button>
          <Button onClick={() => setIsCreating(true)} size="lg">
            <Plus className="mr-2 h-5 w-5" />
            {t('addNewStudent')}
          </Button>
        </div>
      </div>

      {/* Invalid Data Warning */}
      {invalidCount > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{t('invalidDataWarningTitle')}</AlertTitle>
          <AlertDescription>
            {t('invalidDataWarningMessage').replace('{count}', invalidCount.toString())}
          </AlertDescription>
        </Alert>
      )}

      {/* Search and Filter Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t('searchStudents')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-12 pl-10 text-base"
              />
            </div>
            <Select value={filterClass} onValueChange={setFilterClass}>
              <SelectTrigger className="h-12 w-full text-base sm:w-[200px]">
                <SelectValue placeholder={t('filterByClass')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('all')}</SelectItem>
                {classes?.map((classItem) => (
                  <SelectItem key={classItem.className} value={classItem.className}>
                    {classItem.className}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Students Table or Empty State */}
      {filteredStudents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="mb-2 text-lg font-medium text-muted-foreground">{t('noStudents')}</p>
            <p className="mb-6 text-sm text-muted-foreground">{t('addFirstStudent')}</p>
            <div className="flex gap-2">
              <Button onClick={() => setIsImporting(true)} variant="outline">
                <Upload className="mr-2 h-4 w-4" />
                {t('importStudents')}
              </Button>
              <Button onClick={() => setIsCreating(true)}>
                <Plus className="mr-2 h-4 w-4" />
                {t('addNewStudent')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('rollNumber')}</TableHead>
                    <TableHead>{t('studentName')}</TableHead>
                    <TableHead>{t('class')}</TableHead>
                    <TableHead>{t('section')}</TableHead>
                    <TableHead>{t('parentMobile')}</TableHead>
                    <TableHead className="text-right">{t('actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => {
                    const key = getStudentKey(student);
                    return (
                      <TableRow key={key}>
                        <TableCell className="font-medium">{student.rollNumber.toString()}</TableCell>
                        <TableCell>{student.studentName}</TableCell>
                        <TableCell>{student.className}</TableCell>
                        <TableCell>
                          <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                            {student.section}
                          </span>
                        </TableCell>
                        <TableCell>{student.parentMobile || '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setEditingStudent(student)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteConfirmStudent(student)}
                              disabled={isDeleting}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Student Form Dialog - only mount when needed */}
      {(isCreating || editingStudent) && (
        <StudentForm
          student={editingStudent}
          onClose={() => {
            setIsCreating(false);
            setEditingStudent(null);
          }}
        />
      )}

      {/* Import Dialog - only mount when open */}
      {isImporting && <StudentImportDialog open={isImporting} onClose={() => setIsImporting(false)} />}

      {/* Bulk WhatsApp Dialog - only mount when open */}
      {showBulkWhatsApp && (
        <BulkWhatsAppDialog
          open={showBulkWhatsApp}
          onClose={() => setShowBulkWhatsApp(false)}
          students={filteredStudents}
        />
      )}

      {/* Class Promote Dialog - only mount when open */}
      {showPromoteDialog && (
        <ClassPromoteDialog open={showPromoteDialog} onClose={() => setShowPromoteDialog(false)} />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirmStudent} onOpenChange={(open) => !open && setDeleteConfirmStudent(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteStudentConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{deleteConfirmMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
