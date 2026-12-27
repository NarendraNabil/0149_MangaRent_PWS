'use strict';

module.exports = (sequelize, DataTypes) => {
  const Rental = sequelize.define(
    'Rental',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
      },
      volume_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'volumes',
          key: 'id',
        },
      },
      durasi_hari: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      total_harga: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        get() {
          const raw = this.getDataValue('total_harga');
          return raw === null || raw === undefined ? null : Number(raw);
        },
      },
      status: {
        type: DataTypes.ENUM('Dipinjam', 'Dikembalikan'),
        allowNull: false,
        defaultValue: 'Dipinjam',
      },
      tanggal_sewa: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'rentals',
      timestamps: false,
    }
  );

  Rental.associate = (models) => {
    Rental.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
    Rental.belongsTo(models.Volume, {
      foreignKey: 'volume_id',
      as: 'volume',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  };

  return Rental;
};
