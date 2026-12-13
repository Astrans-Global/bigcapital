import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiCommonHeaders } from '@/common/decorators/ApiCommonHeaders';
import { FileInterceptor } from '@/common/interceptors/file.interceptor';
import { AcceptType } from '@/constants/accept-type';
import { RequirePermission } from '@/modules/Roles/RequirePermission.decorator';
import { PermissionGuard } from '@/modules/Roles/Permission.guard';
import { AuthorizationGuard } from '@/modules/Roles/Authorization.guard';
import { AbilitySubject } from '@/modules/Roles/Roles.types';
import { PreferencesAction } from '@/modules/Settings/Settings.types';
import { ReportsAction } from '../../types/Report.types';
import { RdCollectionService } from './RdCollection.service';
import { RdSalesService } from './RdSales.service';
import { RdBreakdownService } from './RdBreakdown.service';
import { RdSettingsService } from './RdSettings.service';
import {
  RdMonthQueryDto,
  SaveAreaSettingsDto,
  SaveBankLabelsDto,
  SaveBucketsDto,
  SaveGrnPicksDto,
  SaveItemMapsDto,
} from './RdReports.dto';

@Controller('reports')
@ApiTags('Reports')
@ApiCommonHeaders()
@UseGuards(AuthorizationGuard, PermissionGuard)
export class RdReportsController {
  constructor(
    private readonly collection: RdCollectionService,
    private readonly sales: RdSalesService,
    private readonly breakdown: RdBreakdownService,
    private readonly settings: RdSettingsService,
  ) {}

  @Get('rd-collection')
  @RequirePermission(
    ReportsAction.READ_CUSTOMERS_TRANSACTIONS,
    AbilitySubject.Report,
  )
  @ApiOperation({ summary: 'RD Collection for a month, by bank and area.' })
  async collectionReport(
    @Query() query: RdMonthQueryDto,
    @Res({ passthrough: true }) res: Response,
    @Headers('accept') acceptHeader: string,
  ) {
    if (this.wantsFile(acceptHeader, query.format)) {
      const buffer = await this.collection.xlsx(query.month);
      this.sendFile(res, buffer, `RD Collection ${query.month}.xlsx`);
      return;
    }
    return this.collection.report(query.month);
  }

  @Put('rd-collection/bank-labels')
  @RequirePermission(PreferencesAction.Mutate, AbilitySubject.Preferences)
  saveBankLabels(@Body() body: SaveBankLabelsDto) {
    return this.settings.saveBanks(body.labels);
  }

  @Get('rd-sales')
  @RequirePermission(ReportsAction.READ_SALES_BY_ITEMS, AbilitySubject.Report)
  @ApiOperation({ summary: 'RD Sales outlet report for a month.' })
  async salesReport(
    @Query() query: RdMonthQueryDto,
    @Res({ passthrough: true }) res: Response,
    @Headers('accept') acceptHeader: string,
  ) {
    const areaId = this.areaId(query.areaId);
    if (this.wantsFile(acceptHeader, query.format)) {
      const file = await this.sales.download(query.month, areaId);
      this.sendFile(res, file.buffer, file.filename, file.mime);
      return;
    }
    return this.sales.preview(query.month, areaId);
  }

  @Put('rd-sales/item-maps')
  @RequirePermission(PreferencesAction.Mutate, AbilitySubject.Preferences)
  saveItemMaps(@Body() body: SaveItemMapsDto) {
    return this.settings.saveMaps(body.maps);
  }

  @Put('rd-sales/area-settings')
  @RequirePermission(PreferencesAction.Mutate, AbilitySubject.Preferences)
  saveAreaSettings(@Body() body: SaveAreaSettingsDto) {
    return this.settings.saveAreas(body.areas);
  }

  @Get('rd-sales-breakdown')
  @RequirePermission(ReportsAction.READ_SALES_BY_ITEMS, AbilitySubject.Report)
  @ApiOperation({ summary: 'RD Sales Breakdown for a month.' })
  async breakdownReport(
    @Query() query: RdMonthQueryDto,
    @Res({ passthrough: true }) res: Response,
    @Headers('accept') acceptHeader: string,
  ) {
    if (this.wantsFile(acceptHeader, query.format)) {
      const buffer = await this.breakdown.xlsx(query.month);
      this.sendFile(res, buffer, `RD Sales Breakdown ${query.month}.xlsx`);
      return;
    }
    return this.breakdown.preview(query.month);
  }

  @Put('rd-sales-breakdown/picks')
  @RequirePermission(PreferencesAction.Mutate, AbilitySubject.Preferences)
  savePicks(@Body() body: SaveGrnPicksDto) {
    return this.settings.savePicks(body.picks);
  }

  @Put('rd-sales-breakdown/buckets')
  @RequirePermission(PreferencesAction.Mutate, AbilitySubject.Preferences)
  saveBuckets(@Body() body: SaveBucketsDto) {
    return this.settings.saveBuckets(body.rows);
  }

  @Post('rd-reports/template')
  @RequirePermission(PreferencesAction.Mutate, AbilitySubject.Preferences)
  @UseInterceptors(FileInterceptor('file'))
  uploadTemplate(
    @Query('kind') kind: string,
    @UploadedFile() file: { originalname?: string; buffer?: Buffer },
  ) {
    return this.settings.saveTemplate(kind, file);
  }

  @Delete('rd-reports/template/:kind')
  @RequirePermission(PreferencesAction.Mutate, AbilitySubject.Preferences)
  resetTemplate(@Param('kind') kind: string) {
    return this.settings.resetTemplate(kind);
  }

  private areaId(value?: string): number | undefined {
    if (!value || value === 'all') return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  private wantsFile(acceptHeader: string | undefined, format?: string) {
    const accept = acceptHeader || '';
    return (
      format === 'xlsx' ||
      accept.includes(AcceptType.ApplicationXlsx) ||
      accept.includes('spreadsheetml')
    );
  }

  private sendFile(
    res: Response,
    buffer: Buffer,
    filename: string,
    mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ) {
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename.replace(/"/g, '')}"`,
    );
    res.setHeader('Content-Type', mime);
    res.send(buffer);
  }
}
