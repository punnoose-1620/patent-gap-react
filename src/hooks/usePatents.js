import { useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  setPatents,
  appendPatents,
  setPagination,
  setStats,
  addPatent,
  setSelectedPatent,
  setFilters
} from "../store/slices/patentSlice";
import { useUI } from "./useUI";
import { patentApi } from "../api/patentApi";

export const usePatents = () => {
  const dispatch = useDispatch();
  const statsRequest = useRef(null);
  const { setLoading, setError } = useUI();
  const session = JSON.parse(localStorage.getItem('session') || '{}');
  const userId = session?.user_id || session?.user?.id || null;

  // ✅ Wrapped in useCallback — stable reference, won't cause infinite loops
  // folderId: null (all), 'unsorted', or a folder uuid — maps to /my-cases?folder_id=
  const loadPatents = useCallback(async (page = 1, append = false, folderId = null) => {
    try {
      const apiFolderId =
        folderId === '__unsorted__' ? 'unsorted' : (folderId || null);

      const result = await patentApi.getMyCases(page, apiFolderId);
      const cases = result?.items || [];
      console.log(`Loaded patents (page ${page}, folder=${apiFolderId}):`, cases);
      const pagination = result?.pagination || {};
      if (append) {
        dispatch(appendPatents(cases));
      } else {
        dispatch(setPatents(cases));
      }
      dispatch(setPagination({
        page: pagination.page || page,
        pageSize: pagination.page_size || 10,
        total: pagination.total || 0,
        totalPages: pagination.total_pages || 0,
        hasNext: !!pagination.has_next,
      }));

      return {
        total: pagination.total || 0,
        folderId: folderId || null,
      };
    } catch (error) {
      console.error('Failed to load patents:', error);
      return null;
    }
  }, [dispatch]); // ← only dispatch as dependency (it's stable from Redux)

  const loadStats = useCallback(() => {
    if (statsRequest.current?.userId === userId) return statsRequest.current.promise;

    const request = { userId };
    statsRequest.current = request;
    dispatch(setStats({ requestStatus: 'loading' }));
    request.promise = (async () => {
      try {
        const stats = await patentApi.getStats(userId);
        if (statsRequest.current !== request) return;
        if (!stats || typeof stats !== 'object' || Array.isArray(stats) || stats.success === false) {
          throw new Error('Invalid statistics response');
        }
        dispatch(setStats({
          activeScans: stats.activeScans || 0,
          patentsAnalyzed: stats.patentsAnalyzed || 0,
          highRiskMatches: stats.highRiskMatches || 0,
          clearedPatents: stats.clearedPatents || 0,
          lastScanDate: stats.lastScanDate || null,
          newResults: stats.newResults || 0,
          requestStatus: 'loaded',
        }));
      } catch (error) {
        if (statsRequest.current === request) {
          dispatch(setStats({ requestStatus: 'error' }));
          console.error('Failed to load stats:', error);
        }
      } finally {
        if (statsRequest.current === request) statsRequest.current = null;
      }
    })();
    return request.promise;
  }, [dispatch, userId]);

  const fetchFromUspto = async (patentNumber) => {
    try {
      const data = await patentApi.fetchFromUspto(patentNumber);
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const generateDescription = async (caseId) => {
    try {
      const data = await patentApi.generateDescription(caseId);
      return { success: true, summary: data.summary };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const createPatent = async (caseDetails) => {
    try {
      const data = await patentApi.createPatent(caseDetails);
      if (data.case_data) {
        dispatch(addPatent(data.case_data));
      }
      return { success: true, caseId: data.case_id, caseData: data.case_data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const runAnalysis = async (caseId) => {
    try {
      const claims = await patentApi.getClaims(caseId);
      const analysisData = await patentApi.getInfringementAnalysis(caseId);
      if (analysisData.similar_infringements?.length > 0) {
        await patentApi.updateCase(caseId, {
          infringements: analysisData.similar_infringements,
          claims,
        });
      }
      return { success: true, data: analysisData };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const selectPatent = (patent) => dispatch(setSelectedPatent(patent));
  const filterPatents = (filters) => dispatch(setFilters(filters));

  return {
    loadPatents,
    loadStats,
    fetchFromUspto,
    generateDescription,
    createPatent,
    runAnalysis,
    selectPatent,
    filterPatents,
  };
};