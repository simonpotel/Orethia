// parseur de messages binaires

#include "Network/MessageParser.h"

TArray<uint8> FMessageParser::EncodeMessage(int32 Type, const TArray<uint8>& Data)
{
	int32 DataSize = Data.Num();
	TArray<uint8> Buffer;
	Buffer.SetNumZeroed(8 + DataSize);
	WriteInt32(Buffer, 0, Type);
	WriteInt32(Buffer, 4, DataSize);
	if (DataSize > 0)
	{
		FMemory::Memcpy(Buffer.GetData() + 8, Data.GetData(), DataSize);
	}
	return Buffer;
}

bool FMessageParser::DecodeMessage(const TArray<uint8>& Buffer, int32& OutType, int32& OutSize, TArray<uint8>& OutData)
{
	if (Buffer.Num() < 8) return false;
	OutType = ReadInt32(Buffer, 0);
	OutSize = ReadInt32(Buffer, 4);
	if (OutSize > 0 && Buffer.Num() >= 8 + OutSize)
	{
		OutData.SetNumUninitialized(OutSize);
		FMemory::Memcpy(OutData.GetData(), Buffer.GetData() + 8, OutSize);
	}
	return true;
}

bool FMessageParser::ParseBatchPacket(const TArray<uint8>& Buffer, int32& OutPacketType, TArray<TArray<uint8>>& OutPackets)
{
	if (Buffer.Num() < 12) return false;
	
	// format: [packetType: 4] [count: 4] [packetSize: 4] [packets...]
	OutPacketType = ReadInt32(Buffer, 0);
	int32 Count = ReadInt32(Buffer, 4);
	int32 PacketSize = ReadInt32(Buffer, 8);
	
	OutPackets.Empty();
	int32 Offset = 12;
	for (int32 i = 0; i < Count; i++)
	{
		if (Offset + PacketSize > Buffer.Num()) break;
		TArray<uint8> Packet;
		Packet.SetNumUninitialized(PacketSize);
		FMemory::Memcpy(Packet.GetData(), Buffer.GetData() + Offset, PacketSize);
		OutPackets.Add(Packet);
		Offset += PacketSize;
	}
	return true;
}

TArray<FLobbyInfo> FMessageParser::ParseLobbyList(const TArray<uint8>& Buffer)
{
	TArray<FLobbyInfo> Lobbies;
	if (Buffer.Num() < 4) return Lobbies;
	
	int32 Count = ReadInt32(Buffer, 0);
	int32 Offset = 4;
	for (int32 i = 0; i < Count; i++)
	{
		if (Offset + 12 > Buffer.Num()) break;
		FLobbyInfo Info;
		Info.Id = ReadInt32(Buffer, Offset);
		Info.PlayerCount = ReadInt32(Buffer, Offset + 4);
		Info.MaxPlayers = ReadInt32(Buffer, Offset + 8);
		Lobbies.Add(Info);
		Offset += 12;
	}
	return Lobbies;
}

FPacketLobbyJoined FMessageParser::ParseLobbyJoined(const TArray<uint8>& Buffer)
{
	FPacketLobbyJoined Result;
	if (Buffer.Num() >= 9)
	{
		Result.LobbyId = ReadInt32(Buffer, 0);
		Result.bSuccess = Buffer[4] != 0;
		Result.PlayerId = ReadInt32(Buffer, 5);
	}
	return Result;
}

FEntityState FMessageParser::ParseEntityState(const TArray<uint8>& Buffer, int32 Offset)
{
	FEntityState State;
	if (Buffer.Num() < Offset + 128) return State;
	
	// format binaire: voir server/includes/net/packets/
	State.Id = ReadInt32(Buffer, Offset);
	// position: x, y, z (converti de y-up vers z-up pour unreal)
	State.Position = FVector(
		ReadFloat(Buffer, Offset + 4),
		ReadFloat(Buffer, Offset + 12),
		ReadFloat(Buffer, Offset + 8)
	);
	State.Rotation = FRotator(
		ReadFloat(Buffer, Offset + 16),
		ReadFloat(Buffer, Offset + 20),
		ReadFloat(Buffer, Offset + 24)
	);
	State.Scale = ReadFloat(Buffer, Offset + 28);
	State.AnimId = ReadInt32(Buffer, Offset + 32);
	State.Destination = FVector(
		ReadFloat(Buffer, Offset + 36),
		ReadFloat(Buffer, Offset + 44),
		ReadFloat(Buffer, Offset + 40)
	);
	State.Velocity = FVector(
		ReadFloat(Buffer, Offset + 48),
		ReadFloat(Buffer, Offset + 56),
		ReadFloat(Buffer, Offset + 52)
	);
	State.FinalAnimId = ReadInt32(Buffer, Offset + 60);
	State.ModelPath = ReadString(Buffer, Offset + 64, 64);
	
	return State;
}

FPacketEntityMove FMessageParser::ParseEntityMove(const TArray<uint8>& Buffer, int32 Offset)
{
	FPacketEntityMove Move;
	if (Buffer.Num() < Offset + 60) return Move;
	
	Move.Id = ReadInt32(Buffer, Offset);
	Move.Position = FVector(
		ReadFloat(Buffer, Offset + 4),
		ReadFloat(Buffer, Offset + 12),
		ReadFloat(Buffer, Offset + 8)
	);
	Move.Rotation = FRotator(
		ReadFloat(Buffer, Offset + 16),
		ReadFloat(Buffer, Offset + 20),
		ReadFloat(Buffer, Offset + 24)
	);
	Move.Destination = FVector(
		ReadFloat(Buffer, Offset + 28),
		ReadFloat(Buffer, Offset + 36),
		ReadFloat(Buffer, Offset + 32)
	);
	Move.Velocity = FVector(
		ReadFloat(Buffer, Offset + 40),
		ReadFloat(Buffer, Offset + 48),
		ReadFloat(Buffer, Offset + 44)
	);
	Move.MoveAnimId = ReadInt32(Buffer, Offset + 52);
	Move.FinalAnimId = ReadInt32(Buffer, Offset + 56);
	
	return Move;
}

int32 FMessageParser::ParseEntityDelete(const TArray<uint8>& Buffer)
{
	return Buffer.Num() >= 4 ? ReadInt32(Buffer, 0) : -1;
}

TArray<uint8> FMessageParser::EncodeJoinLobby(int32 LobbyId)
{
	TArray<uint8> Buffer;
	Buffer.SetNumZeroed(4);
	WriteInt32(Buffer, 0, LobbyId);
	return Buffer;
}

int32 FMessageParser::ReadInt32(const TArray<uint8>& Buffer, int32 Offset)
{
	if (Offset + 4 > Buffer.Num()) return 0;
	return Buffer[Offset] | (Buffer[Offset + 1] << 8) | (Buffer[Offset + 2] << 16) | (Buffer[Offset + 3] << 24);
}

float FMessageParser::ReadFloat(const TArray<uint8>& Buffer, int32 Offset)
{
	int32 IntVal = ReadInt32(Buffer, Offset);
	return *reinterpret_cast<float*>(&IntVal);
}

FString FMessageParser::ReadString(const TArray<uint8>& Buffer, int32 Offset, int32 MaxLength)
{
	if (Offset >= Buffer.Num()) return FString();
	
	// trouve le premier null terminator
	int32 End = Offset;
	while (End < Offset + MaxLength && End < Buffer.Num() && Buffer[End] != 0) End++;
	
	TArray<char> Chars;
	Chars.SetNumUninitialized(End - Offset + 1);
	FMemory::Memcpy(Chars.GetData(), Buffer.GetData() + Offset, End - Offset);
	Chars[End - Offset] = 0;
	
	return FString(UTF8_TO_TCHAR(Chars.GetData()));
}

void FMessageParser::WriteInt32(TArray<uint8>& Buffer, int32 Offset, int32 Value)
{
	if (Offset + 4 > Buffer.Num()) return;
	Buffer[Offset] = Value & 0xFF;
	Buffer[Offset + 1] = (Value >> 8) & 0xFF;
	Buffer[Offset + 2] = (Value >> 16) & 0xFF;
	Buffer[Offset + 3] = (Value >> 24) & 0xFF;
}
