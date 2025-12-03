import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { SegmentStrip } from './components/SegmentStrip';
import { RemakeModal } from './components/RemakeModal';
import { EditorState, Segment, RemakeModalState, RemakeTask } from './types';
import { TOTAL_DURATION, MOCK_RAW_SEGMENTS, SAMPLE_VIDEO_URL } from './constants';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';

const App: React.FC = () => {
  // --- State ---
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [editorState, setEditorState] = useState<EditorState>(EditorState.SPLICING);
  const [splicingProgress, setSplicingProgress] = useState(0);
  const [segments, setSegments] = useState<Segment[]>(MOCK_RAW_SEGMENTS);

  // Remake Workflow State
  const [remakeTasks, setRemakeTasks] = useState<Record<string, RemakeTask[]>>({}); // SegmentId -> Tasks[]
  const [applyingSegmentId, setApplyingSegmentId] = useState<string | null>(null);
  const [newlyModifiedSegments, setNewlyModifiedSegments] = useState<Set<string>>(new Set());

  // Toast State
  const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });

  // Modal State Logic - Store view state for each segment
  const [segmentViewStates, setSegmentViewStates] = useState<Record<string, 'INPUT' | 'RESULTS'>>({});
  const [remakeModal, setRemakeModal] = useState<RemakeModalState & { initialView?: 'INPUT' | 'RESULTS' }>({
    isOpen: false,
    segmentId: null,
    autoClosed: false,
    initialView: 'INPUT'
  });

  // Save Changes State
  const [baselineSegments, setBaselineSegments] = useState<Segment[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Refs
  const requestRef = useRef<number | undefined>(undefined);
  const lastTimeRef = useRef<number | undefined>(undefined);
  const prevTasksRef = useRef<Record<string, RemakeTask[]>>({});

  // --- Toast Helper ---
  const showToast = (message: string) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
  };

  // --- Deep Equality Check Utility ---
  const deepEqual = (a: any, b: any): boolean => {
    return JSON.stringify(a) === JSON.stringify(b);
  };

  // --- Save Handler ---
  const handleSave = () => {
    setBaselineSegments([...segments]);
    setHasUnsavedChanges(false);
    showToast('Changes saved');
    // TODO: Persist to backend/localStorage if needed
  };

  // --- 1. Splicing Simulation (Initial Load) ---
  useEffect(() => {
    if (editorState === EditorState.SPLICING) {
      const interval = setInterval(() => {
        setSplicingProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            normalizeSegments();
            setEditorState(EditorState.EDITING);

            // Auto-select first segment and open Remake modal
            setTimeout(() => {
              const firstSegment = segments[0];
              if (firstSegment) {
                setCurrentTime(firstSegment.startTime);
                setRemakeModal({
                  isOpen: true,
                  segmentId: segments[0].id,
                  autoClosed: false,
                  initialView: 'INPUT'
                });
                // Initialize baseline snapshot after splicing completes
                setBaselineSegments([...segments]);
              }
            }, 300); // Small delay for smooth transition

            return 100;
          }
          // Fast initially, slow at end
          const increment = prev < 80 ? 2 : 0.5;
          return prev + increment;
        });
      }, 50);
      return () => clearInterval(interval);
    }
  }, [editorState, segments]);

  // --- Change Detection ---
  useEffect(() => {
    if (baselineSegments.length > 0) {
      const hasChanges = !deepEqual(segments, baselineSegments);
      setHasUnsavedChanges(hasChanges);
    }
  }, [segments, baselineSegments]);

  // --- 2. Playback Logic ---
  const animate = (time: number) => {
    if (lastTimeRef.current !== undefined) {
      const deltaTime = (time - lastTimeRef.current) / 1000;
      setCurrentTime(prev => {
        const nextTime = prev + deltaTime;
        if (nextTime >= TOTAL_DURATION) {
          setIsPlaying(false);
          return TOTAL_DURATION;
        }

        // Modal Auto-Close Boundary Check
        if (remakeModal.isOpen && remakeModal.segmentId) {
          const activeSeg = segments.find(s => s.id === remakeModal.segmentId);
          if (activeSeg && (nextTime < activeSeg.startTime || nextTime > activeSeg.endTime)) {
            setRemakeModal(prev => ({ ...prev, isOpen: false, autoClosed: true }));
          }
        }

        return nextTime;
      });
    }
    lastTimeRef.current = time;
    if (isPlaying) {
      requestRef.current = requestAnimationFrame(animate);
    }
  };

  useEffect(() => {
    if (isPlaying) {
      lastTimeRef.current = performance.now();
      requestRef.current = requestAnimationFrame(animate);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying, remakeModal.isOpen, segments]);

  // Auto-collapse modal when video starts playing
  // Auto-expand modal when video is paused or reaches the end
  useEffect(() => {
    // Compute active segment based on currentTime
    const activeSegment = segments.find(s => currentTime >= s.startTime && currentTime < s.endTime);
    const activeSegmentId = activeSegment?.id || null;

    if (isPlaying && remakeModal.isOpen) {
      // Video started playing - auto-collapse modal
      setRemakeModal(prev => ({ ...prev, autoClosed: true }));
    } else if (!isPlaying && !isDraggingRef.current && activeSegmentId) {
      // Video paused/stopped and NOT dragging - auto-expand modal to show active segment
      // Use saved view state if exists, otherwise determine based on tasks
      const segmentTasks = remakeTasks[activeSegmentId] || [];
      const hasTasks = segmentTasks.length > 0;
      const savedView = segmentViewStates[activeSegmentId];
      const initialView: 'INPUT' | 'RESULTS' = savedView || (hasTasks ? 'RESULTS' : 'INPUT');

      setRemakeModal({
        isOpen: true,
        segmentId: activeSegmentId,
        autoClosed: false,
        initialView: initialView
      });
    }
  }, [isPlaying, currentTime, segments, remakeTasks, segmentViewStates]);

  // Ref to track dragging state to avoid dependency loops or stale closures in the effect above if we used state
  const isDraggingRef = useRef(false);

  const handleDragStart = () => {
    isDraggingRef.current = true;
    if (remakeModal.isOpen) {
      setRemakeModal(prev => ({ ...prev, autoClosed: true }));
    }
  };

  const handleDragEnd = () => {
    isDraggingRef.current = false;
    // Compute active segment at drag end time
    const activeSegment = segments.find(s => currentTime >= s.startTime && currentTime < s.endTime);
    const activeSegmentId = activeSegment?.id || null;

    // If paused and there's an active segment, expand modal
    if (!isPlaying && activeSegmentId) {
      // Use saved view state if exists, otherwise determine based on tasks
      const segmentTasks = remakeTasks[activeSegmentId] || [];
      const hasTasks = segmentTasks.length > 0;
      const savedView = segmentViewStates[activeSegmentId];
      const initialView: 'INPUT' | 'RESULTS' = savedView || (hasTasks ? 'RESULTS' : 'INPUT');

      setRemakeModal({
        isOpen: true,
        segmentId: activeSegmentId,
        autoClosed: false,
        initialView: initialView
      });
    }
  };

  // --- 3. Segment Normalization ---
  const normalizeSegments = () => {
    setSegments(prev => {
      let newSegments: Segment[] = [];

      // 1. Filter & Merge (< 0.5s)
      // Calculate duration from startTime and endTime
      const filtered = prev.filter(s => (s.endTime - s.startTime) >= 0.5);

      // 2. Split (> 10s)
      filtered.forEach(seg => {
        const duration = seg.endTime - seg.startTime;
        if (duration > 10) {
          const parts = Math.ceil(duration / 10);
          const partDuration = duration / parts;
          for (let i = 0; i < parts; i++) {
            newSegments.push({
              ...seg,
              id: `${seg.id}_part_${i}`,
              startTime: seg.startTime + (i * partDuration),
              endTime: seg.startTime + ((i + 1) * partDuration),
              index: newSegments.length + 1,
              status: 'ready'
            });
          }
        } else {
          newSegments.push({ ...seg, index: newSegments.length + 1, status: 'ready' });
        }
      });

      // Recalculate indices
      return newSegments.map((s, i) => ({ ...s, index: i + 1 }));
    });
  };

  // --- 4. Remake Task Simulation Engine ---
  useEffect(() => {
    const interval = setInterval(() => {
      setRemakeTasks(prevAll => {
        const nextAll = { ...prevAll };
        let hasChanges = false;
        let completedTaskFound = false;

        Object.keys(nextAll).forEach(segId => {
          const tasks = nextAll[segId];
          const updatedTasks = tasks.map(task => {
            if (task.status !== 'processing') return task;

            // -- Progress Logic --
            let newProgress = task.progress;

            // Error triggers based on prompt keywords for demo
            if (task.prompt.toLowerCase().includes('audit') && task.progress > 15) {
              return {
                ...task,
                status: 'failed',
                errorType: 'content_audit',
                progress: 0
              } as RemakeTask;
            }

            if (task.prompt.toLowerCase().includes('fail') && task.progress > 50) {
              return {
                ...task,
                status: 'failed',
                errorType: 'system_error',
                progress: 0
              } as RemakeTask;
            }

            // Speed Curves
            if (task.progress < 30) {
              // Stage 1: Banana Pro (Fast)
              newProgress += Math.random() * 2;
            } else if (task.progress < 90) {
              // Stage 2: Img2Video (Slow)
              newProgress += Math.random() * 0.4;
            } else if (task.progress < 99) {
              // Stage 3: Post-processing (Medium)
              newProgress += Math.random() * 1;
            } else {
              // Stuck at 99 for a bit before finish
              if (Math.random() > 0.8) newProgress = 100;
            }

            if (newProgress >= 100) {
              completedTaskFound = true;
              return { ...task, progress: 100, status: 'completed' as const, videoUrl: SAMPLE_VIDEO_URL };
            }

            return { ...task, progress: newProgress };
          });

          if (JSON.stringify(tasks) !== JSON.stringify(updatedTasks)) {
            nextAll[segId] = updatedTasks;
            hasChanges = true;
          }
        });

        if (completedTaskFound) {
          // We can show a toast here, but we need to be careful not to spam if multiple finish
          // For this demo, assuming one at a time mostly.
          // We need to call showToast, but we are inside a state updater.
          // Better to use a separate effect to watch for completion, but for simplicity/demo:
          // We'll just set a flag outside or use a ref? 
          // Actually, let's just trigger it via a side effect of the state change in another useEffect if needed.
          // Or simpler: just let the user see the result in the modal. 
          // The requirement says: "When results page loading is complete, appear a global toast".
        }

        return hasChanges ? nextAll : prevAll;
      });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  // Effect to detect task completion and show toast
  useEffect(() => {
    // Check all segments for newly completed tasks
    Object.keys(remakeTasks).forEach(segmentId => {
      const currentTasks = remakeTasks[segmentId] || [];
      const previousTasks = prevTasksRef.current[segmentId] || [];

      currentTasks.forEach((currentTask, index) => {
        const previousTask = previousTasks[index];

        // Detect transition from processing to completed
        if (
          currentTask.status === 'completed' &&
          previousTask &&
          previousTask.status === 'processing'
        ) {
          showToast("Generation Complete");
          // Mark as unread/new
          setNewlyModifiedSegments(prev => new Set(prev).add(segmentId));
        }
      });
    });

    // Update ref with current state
    prevTasksRef.current = remakeTasks;
  }, [remakeTasks]);

  // --- Timeline Seek Handler ---
  const handleSeek = (time: number) => {
    setCurrentTime(time);
    setIsPlaying(false); // Auto-pause on manual seek
  };

  // --- Segment Click Handler ---
  const handleSegmentClick = (segment: Segment, relativePosition: number = 0) => {
    // Calculate precise time based on click position
    const segmentDuration = segment.endTime - segment.startTime;
    const clickTime = segment.startTime + (relativePosition * segmentDuration);

    // Update time and pause playback
    setCurrentTime(clickTime);
    setIsPlaying(false);

    // Check if this segment has any tasks (especially processing or completed ones)
    const segmentTasks = remakeTasks[segment.id] || [];
    const hasTasks = segmentTasks.length > 0;

    // Use saved view state if exists, otherwise determine based on tasks
    const savedView = segmentViewStates[segment.id];
    const initialView: 'INPUT' | 'RESULTS' = savedView || (hasTasks ? 'RESULTS' : 'INPUT');

    // Open the modal for this segment
    setRemakeModal({
      isOpen: true,
      segmentId: segment.id,
      autoClosed: false,
      initialView: initialView
    });
  };

  const handleGenerateRemake = (prompt: string, images: string[]) => {
    if (!remakeModal.segmentId) return;

    const newTask: RemakeTask = {
      id: Math.random().toString(36).substr(2, 9),
      segmentId: remakeModal.segmentId,
      status: 'processing',
      progress: 0,
      prompt: prompt,
      createdAt: Date.now()
    };

    setRemakeTasks(prev => ({
      ...prev,
      [remakeModal.segmentId!]: [...(prev[remakeModal.segmentId!] || []), newTask]
    }));
  };

  // --- Pseudo Progress Simulation ---
  useEffect(() => {
    const intervals: NodeJS.Timeout[] = [];
    const completionTimeouts: NodeJS.Timeout[] = [];

    // Find all processing tasks
    Object.values(remakeTasks).flat().forEach((task: RemakeTask) => {
      if (task.status === 'processing' && task.progress < 99) {
        const interval = setInterval(() => {
          setRemakeTasks(prev => {
            const segmentTasks = prev[task.segmentId] || [];
            const updatedTasks = segmentTasks.map(t => {
              if (t.id === task.id && t.status === 'processing') {
                const currentProgress = t.progress;
                let increment = 0;

                // Stage-based progress speed
                if (currentProgress < 30) {
                  // Stage 1: 0-30% - Generating Image (faster)
                  increment = 2.0;
                } else if (currentProgress < 90) {
                  // Stage 2: 30-90% - Image to Video (medium)
                  increment = 1.0;
                } else if (currentProgress < 99) {
                  // Stage 3: 90-99% - Post Processing (slower)
                  increment = 0.5;
                } else {
                  // Stop at 99%, wait for actual completion
                  return t;
                }

                const newProgress = Math.min(currentProgress + increment, 99);

                // If reached 99%, schedule completion after 3-5 seconds
                if (newProgress >= 99 && currentProgress < 99) {
                  const completionDelay = 3000 + Math.random() * 2000; // 3-5 seconds
                  const timeout = setTimeout(() => {
                    setRemakeTasks(prevTasks => {
                      const tasks = prevTasks[task.segmentId] || [];
                      const completedTasks = tasks.map(completingTask => {
                        if (completingTask.id === task.id) {
                          return {
                            ...completingTask,
                            status: 'completed' as const,
                            progress: 100,
                            videoUrl: `https://picsum.photos/seed/${task.id}/300/533` // Mock video URL
                          };
                        }
                        return completingTask;
                      });

                      // Mark segment as newly modified
                      setNewlyModifiedSegments(prevSet => {
                        const newSet = new Set(prevSet);
                        newSet.add(task.segmentId);
                        return newSet;
                      });

                      return {
                        ...prevTasks,
                        [task.segmentId]: completedTasks
                      };
                    });
                  }, completionDelay);

                  completionTimeouts.push(timeout);
                }

                return { ...t, progress: newProgress };
              }
              return t;
            });

            return {
              ...prev,
              [task.segmentId]: updatedTasks
            };
          });
        }, 1000); // Update every second

        intervals.push(interval);
      }
    });

    // Cleanup intervals and timeouts
    return () => {
      intervals.forEach(interval => clearInterval(interval));
      completionTimeouts.forEach(timeout => clearTimeout(timeout));
    };
  }, [remakeTasks]);


  const handleApplyResult = (task: RemakeTask) => {
    // 1. Set applying state
    setApplyingSegmentId(task.segmentId);

    // 2. Keep modal open (removed close logic)

    // 3. Clear "New" status immediately
    setNewlyModifiedSegments(prev => {
      const next = new Set(prev);
      next.delete(task.segmentId);
      return next;
    });

    // 4. Simulate Application Delay
    setTimeout(() => {
      setSegments(prev => prev.map(s => {
        if (s.id === task.segmentId) {
          return { ...s, thumbnail: `https://picsum.photos/seed/${task.id}/300/533` };
        }
        return s;
      }));
      // Note: We don't add it back to newlyModifiedSegments here, as "Applied" means read/handled.
      setApplyingSegmentId(null);
      showToast("Changes Applied Successfully");
    }, 2000);
  };

  // Handle applying original segment (revert to original)
  const handleApplyOriginal = (segment: Segment) => {
    // 1. Set applying state
    setApplyingSegmentId(segment.id);

    // 2. Clear "New" status immediately
    setNewlyModifiedSegments(prev => {
      const next = new Set(prev);
      next.delete(segment.id);
      return next;
    });

    // 3. Simulate Application Delay - revert to original thumbnail
    setTimeout(() => {
      setSegments(prev => prev.map(s => {
        if (s.id === segment.id) {
          // Revert to original thumbnail (assuming we have it stored somewhere)
          // For now, we'll use a placeholder - in real app, you'd restore from original data
          return { ...s, thumbnail: segment.thumbnail };
        }
        return s;
      }));
      setApplyingSegmentId(null);
      showToast("Reverted to Original");
    }, 2000);
  };

  // Handle view change to save state per segment
  const handleViewChange = (segmentId: string | null, view: 'INPUT' | 'RESULTS') => {
    if (segmentId) {
      setSegmentViewStates(prev => ({
        ...prev,
        [segmentId]: view
      }));
    }
  };

  // --- Render ---

  // Active segment based on playhead position
  const activeSegment = segments.find(s => currentTime >= s.startTime && currentTime < s.endTime);
  const activeSegmentId = activeSegment?.id || null;

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-white overflow-hidden font-sans relative">
      <Header isSaving={false} onSave={() => { }} />

      {/* Global Toast - Green Pill Style */}
      {toast.visible && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-none">
          <div className="bg-[#4caf50] text-white px-4 py-2 rounded-md shadow-2xl flex items-center gap-2 font-bold text-xs uppercase tracking-wide border border-white/10 backdrop-blur-md">
            <CheckCircle2 size={14} className="text-white" strokeWidth={3} />
            {toast.message}
          </div>
        </div>
      )}

      {/* Main Content Area - Flex column to stack Preview and Controls */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center relative w-full max-w-[1200px] mx-auto">

        {/* Preview Video Container */}
        <div className="flex-1 w-full flex items-center justify-center p-8 min-h-0 relative">
          <div className="relative h-full max-h-full aspect-[9/16] bg-black shadow-2xl rounded-lg overflow-hidden border border-white/5">
            {activeSegment && (
              <div className="w-full h-full relative">
                <img
                  src={activeSegment.thumbnail}
                  className={`w-full h-full object-cover transition-opacity duration-500 ${isPlaying ? 'opacity-0' : 'opacity-100'}`}
                  alt="preview"
                />
                {isPlaying && activeSegment.videoUrl && (
                  <video
                    src={activeSegment.videoUrl}
                    className="absolute inset-0 w-full h-full object-cover"
                    autoPlay
                    loop
                    muted
                  />
                )}
              </div>
            )}
          </div>

          {/* Remake Modal - Positioned Absolute Relative to Main Content Area */}
          {/* Auto-collapse when playing, auto-expand when paused/ended */}
          <div className="absolute top-8 bottom-8 right-6 z-50 flex flex-col justify-center pointer-events-none">
            <div className="pointer-events-auto h-full">
              <RemakeModal
                isOpen={remakeModal.isOpen && !remakeModal.autoClosed}
                onClose={() => setRemakeModal(prev => ({ ...prev, isOpen: false }))}
                segment={segments.find(s => s.id === remakeModal.segmentId) || null}
                onGenerate={handleGenerateRemake}
                tasks={remakeModal.segmentId ? (remakeTasks[remakeModal.segmentId] || []) : []}
                onApply={handleApplyResult}
                onApplyOriginal={handleApplyOriginal}
                initialView={remakeModal.initialView}
                hasNewResults={remakeModal.segmentId ? newlyModifiedSegments.has(remakeModal.segmentId) : false}
                onResultViewed={(taskId) => {
                  // When a result is viewed (played > 3s, seeked, or applied), we clear the "New" status for this segment
                  if (remakeModal.segmentId && newlyModifiedSegments.has(remakeModal.segmentId)) {
                    setNewlyModifiedSegments(prev => {
                      const next = new Set(prev);
                      next.delete(remakeModal.segmentId!);
                      return next;
                    });
                  }
                }}
                onViewChange={(view) => handleViewChange(remakeModal.segmentId, view)}
              />
            </div>
          </div>

        </div>


      </div>

      {/* Segment Strip (No Scroll) - Height is fixed by content but container allows it to sit at bottom */}
      <SegmentStrip
        segments={segments}
        currentTime={currentTime}
        totalDuration={TOTAL_DURATION}
        onSeek={handleSeek}
        splicingProgress={splicingProgress}
        onSegmentClick={handleSegmentClick}
        activeSegmentId={activeSegmentId}
        newlyModifiedSegments={newlyModifiedSegments}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying(!isPlaying)}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      />
    </div>
  );
};

// Import CheckCircle2 for Toast
import { CheckCircle2 } from 'lucide-react';

export default App;