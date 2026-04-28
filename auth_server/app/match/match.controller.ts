import { Controller, Post, Body, HttpCode, UseGuards } from '@nestjs/common';
import { MatchService } from './match.service';
import { InternalGuard } from '../auth/internal.guard';

@Controller('match')
@UseGuards(InternalGuard)
export class MatchController {
    constructor(private readonly matchService: MatchService) {}

    @Post('report')
    @HttpCode(200)
    async reportMatch(@Body() dto: any) {
        return this.matchService.reportMatch(dto);
    }
}
