import { Controller, All, Req, Res } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { Request, Response } from 'express';
import { firstValueFrom } from 'rxjs';

const ROUTE_MAP: Record<string, string> = {
  '/auth': 'http://localhost:3001',
  '/users': 'http://localhost:3002',
  '/orders': 'http://localhost:3003',
  '/restaurants': 'http://localhost:3005',
  '/menu': 'http://localhost:3006',
  '/payments': 'http://localhost:3007',
  '/delivery': 'http://localhost:3008',
};

@Controller()
export class GatewayController {
  constructor(private readonly httpService: HttpService) {}

  @All('*')
  async proxy(@Req() req: Request, @Res() res: Response) {
    const prefix = '/' + req.path.split('/')[1];
    const targetBase = ROUTE_MAP[prefix];

    if (!targetBase) {
      return res.status(404).json({ message: `No route for prefix "${prefix}"` });
    }

    const targetUrl = `${targetBase}${req.path}`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (req.headers.authorization) {
      headers['Authorization'] = req.headers.authorization as string;
    }

    try {
      const response = await firstValueFrom(
        this.httpService.request({
          method: req.method as any,
          url: targetUrl,
          data: req.body,
          headers,
          timeout: 10000,
        }),
      );
      return res.status(response.status).json(response.data);
    } catch (error: any) {
      const status = error?.response?.status || 502;
      const data = error?.response?.data || { message: 'Service unavailable' };
      return res.status(status).json(data);
    }
  }
}
