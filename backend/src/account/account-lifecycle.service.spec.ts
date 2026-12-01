import { beforeEach, describe, expect, it, vi } from "vitest";

import { AccountLifecycleService } from "./account-lifecycle.service";

describe("AccountLifecycleService 软注销", () => {
  let tx: Record<string, any>;
  let prisma: {
    user: { findUnique: ReturnType<typeof vi.fn> };
    asset: { findMany: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let service: AccountLifecycleService;
  let authUsers: { invalidate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    const table = () => ({
      findMany: vi.fn().mockResolvedValue([]),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      update: vi.fn().mockResolvedValue({}),
    });

    tx = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      generationTask: table(),
      asset: table(),
      project: table(),
      creditLot: table(),
      creditReservationItem: table(),
      creditAccount: table(),
      membership: table(),
      loginSession: table(),
      notification: table(),
      accountToken: table(),
      oAuthIdentity: table(),
      userPluginState: table(),
      loginLog: table(),
      user: {
        ...table(),
        findUnique: vi.fn().mockResolvedValue({
          id: "user-1",
          email: "user@example.com",
          role: "user",
          status: "active",
        }),
        count: vi.fn().mockResolvedValue(2),
      },
    };

    prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "user-1",
          email: "user@example.com",
          role: "user",
          status: "active",
        }),
      },
      asset: { findMany: vi.fn().mockResolvedValue([]) },
      $transaction: vi.fn(
        async (work: (client: Record<string, any>) => unknown) => work(tx),
      ),
    };

    authUsers = { invalidate: vi.fn().mockResolvedValue(undefined) };
    service = new AccountLifecycleService(
      prisma as never,
      { get: vi.fn() } as never,
      authUsers as never,
    );
  });

  it("清理第三方身份和插件偏好，避免删除账号继续占用外部身份", async () => {
    await expect(service.softDelete("user-1")).resolves.toMatchObject({
      id: "user-1",
      deleted: true,
    });

    expect(tx.oAuthIdentity.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
    expect(tx.userPluginState.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: expect.objectContaining({ status: "deleted" }),
    });
    expect(authUsers.invalidate).toHaveBeenCalledWith("user-1");
  });

  it("拒绝注销最后一名启用管理员", async () => {
    tx.user.findUnique.mockResolvedValue({
      id: "user-1",
      role: "admin",
      status: "active",
    });
    tx.user.count.mockResolvedValue(1);

    await expect(service.softDelete("user-1")).rejects.toThrow(
      "至少保留一个启用的管理员",
    );
    expect(tx.generationTask.deleteMany).not.toHaveBeenCalled();
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(authUsers.invalidate).not.toHaveBeenCalled();
  });
});
