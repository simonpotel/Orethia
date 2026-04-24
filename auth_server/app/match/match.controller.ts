import { Controller, Post, Body, HttpCode } from '@nestjs/common';
import { MatchService } from './match.service';

@Controller('match')
export class MatchController {
    constructor(private readonly matchService: MatchService) {}

    @Post('report')
    @HttpCode(200)
    async reportMatch(@Body() dto: any) {
        return this.matchService.reportMatch(dto);
    }
}
