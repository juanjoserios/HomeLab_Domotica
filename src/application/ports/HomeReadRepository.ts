import type {
  HomeDevice,
  HomeMeasurementQuery,
  HomeMeasurementResult,
  HomeSpace,
  HomeSummary,
} from '../../domain/homes/Home'

export interface HomeReadRepository {
  getHomes(): Promise<HomeSummary[]>

  getSpaces(homeId: string): Promise<HomeSpace[]>

  getDevices(homeId: string): Promise<HomeDevice[]>

  getMeasurements(
    homeId: string,
    query?: HomeMeasurementQuery,
  ): Promise<HomeMeasurementResult>
}
