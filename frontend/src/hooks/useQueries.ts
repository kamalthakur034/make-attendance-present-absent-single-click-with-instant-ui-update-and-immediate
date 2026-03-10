import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import type {
  UserProfile,
  ClassView,
  StudentView,
  Student,
  AttendanceRecord,
  SectionMapping,
  WhatsAppBulkMessageTemplate,
} from '../backend';
import { toast } from 'sonner';

// Runtime type guard for student data validation
function isValidStudentView(student: any): student is StudentView {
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

// User Profile Queries
export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error('Actor not available');
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

// Classes Queries
export function useListClasses() {
  const { actor, isFetching } = useActor();

  return useQuery<ClassView[]>({
    queryKey: ['classes'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listClasses();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddOrUpdateClass() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ className, sections }: { className: string; sections: string[] }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.addOrUpdateClass(className, sections);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
    },
  });
}

// Students Queries with defensive filtering
export function useListStudents() {
  const { actor, isFetching } = useActor();

  return useQuery<StudentView[]>({
    queryKey: ['students'],
    queryFn: async () => {
      if (!actor) return [];
      try {
        const rawStudents = await actor.listStudents();
        
        // Defensive filtering: only return valid students
        if (!Array.isArray(rawStudents)) {
          console.error('[useListStudents] Backend returned non-array:', rawStudents);
          return [];
        }

        const validStudents = rawStudents.filter((student) => {
          const isValid = isValidStudentView(student);
          if (!isValid) {
            console.warn('[useListStudents] Invalid student data filtered out:', student);
          }
          return isValid;
        });

        return validStudents;
      } catch (error) {
        console.error('[useListStudents] Query error:', error);
        return [];
      }
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSearchStudentsByClassAndSection() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({ className, section }: { className: string; section: string }) => {
      if (!actor) throw new Error('Actor not available');
      try {
        const rawStudents = await actor.searchStudentsByClassAndSection(className, section);
        
        // Defensive filtering
        if (!Array.isArray(rawStudents)) {
          console.error('[useSearchStudents] Backend returned non-array:', rawStudents);
          return [];
        }

        const validStudents = rawStudents.filter((student) => {
          const isValid = isValidStudentView(student);
          if (!isValid) {
            console.warn('[useSearchStudents] Invalid student data filtered out:', student);
          }
          return isValid;
        });

        return validStudents;
      } catch (error) {
        console.error('[useSearchStudents] Mutation error:', error);
        return [];
      }
    },
  });
}

export function useAddOrUpdateStudent() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (student: Student) => {
      if (!actor) throw new Error('Actor not available');
      return actor.addOrUpdateStudent(student);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
    },
  });
}

export function useDeleteStudent() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      className,
      section,
      rollNumber,
    }: {
      className: string;
      section: string;
      rollNumber: bigint | number;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.deleteStudent(className, section, BigInt(rollNumber));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
  });
}

export function usePromoteStudents() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      sourceClassName,
      targetClassName,
      sectionMappings,
    }: {
      sourceClassName: string;
      targetClassName: string;
      sectionMappings: SectionMapping[];
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.promoteStudents(sourceClassName, targetClassName, sectionMappings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
    },
  });
}

// Attendance Queries - Refactored to use React Query cache
export function useGetAttendanceByDateAndClass(
  date: bigint | null,
  className: string,
  section: string
) {
  const { actor, isFetching } = useActor();

  return useQuery<AttendanceRecord[]>({
    queryKey: ['attendance', date?.toString(), className, section],
    queryFn: async () => {
      if (!actor || !date) return [];
      return actor.getAttendanceByDateAndClass(date, className, section);
    },
    enabled: !!actor && !isFetching && !!date && !!className && !!section,
  });
}

export function useMarkAttendance() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      date,
      className,
      section,
      studentRollNumber,
      present,
    }: {
      date: bigint;
      className: string;
      section: string;
      studentRollNumber: bigint;
      present: boolean;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.markAttendance(date, className, section, studentRollNumber, present);
    },
    onMutate: async (variables) => {
      // Cancel any outgoing refetches for this query
      const queryKey = ['attendance', variables.date.toString(), variables.className, variables.section];
      await queryClient.cancelQueries({ queryKey });

      // Snapshot the previous value
      const previousAttendance = queryClient.getQueryData<AttendanceRecord[]>(queryKey);

      // Optimistically update the cache
      queryClient.setQueryData<AttendanceRecord[]>(queryKey, (old) => {
        if (!old) return old;

        // Check if record exists
        const existingIndex = old.findIndex(
          (record) => record.studentRollNumber === variables.studentRollNumber
        );

        if (existingIndex >= 0) {
          // Update existing record
          const updated = [...old];
          updated[existingIndex] = {
            ...updated[existingIndex],
            present: variables.present,
          };
          return updated;
        } else {
          // Add new record
          return [
            ...old,
            {
              date: variables.date,
              className: variables.className,
              section: variables.section,
              studentRollNumber: variables.studentRollNumber,
              present: variables.present,
            },
          ];
        }
      });

      // Return context with the previous value
      return { previousAttendance, queryKey };
    },
    onError: (error, variables, context) => {
      // Rollback to previous value on error
      if (context?.previousAttendance) {
        queryClient.setQueryData(context.queryKey, context.previousAttendance);
      }
      
      // Show error toast in English
      toast.error('Failed to save attendance. Please try again.');
      console.error('Attendance save error:', error);
    },
    onSuccess: (_, variables) => {
      // Refetch to ensure consistency with backend
      queryClient.invalidateQueries({
        queryKey: ['attendance', variables.date.toString(), variables.className, variables.section],
      });
    },
  });
}

// Bulk WhatsApp Template Queries
export function useListBulkMessageTemplates() {
  const { actor, isFetching } = useActor();

  return useQuery<WhatsAppBulkMessageTemplate[]>({
    queryKey: ['bulkMessageTemplates'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listBulkMessageTemplates();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateBulkMessageTemplate() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      name,
      commonMessage,
      studentMessageTemplate,
    }: {
      name: string;
      commonMessage: string;
      studentMessageTemplate: string;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createBulkMessageTemplate(name, commonMessage, studentMessageTemplate);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulkMessageTemplates'] });
    },
  });
}

export function useUpdateBulkMessageTemplate() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      name,
      commonMessage,
      studentMessageTemplate,
    }: {
      id: bigint;
      name: string;
      commonMessage: string;
      studentMessageTemplate: string;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateBulkMessageTemplate(id, name, commonMessage, studentMessageTemplate);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulkMessageTemplates'] });
    },
  });
}

export function useDeleteBulkMessageTemplate() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error('Actor not available');
      return actor.deleteBulkMessageTemplate(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bulkMessageTemplates'] });
    },
  });
}
